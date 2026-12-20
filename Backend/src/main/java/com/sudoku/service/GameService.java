package com.sudoku.service;

import com.sudoku.constants.GameConstants;
import com.sudoku.entity.Game;
import com.sudoku.enums.Difficulty;
import com.sudoku.enums.GameStatus;
import com.sudoku.exception.GameExceptions;
import com.sudoku.mapper.GameMapper;
import com.sudoku.model.GameState;
import com.sudoku.model.MoveHistory;
import com.sudoku.repository.GameRepository;
import com.sudoku.util.BoardUtils;
import com.sudoku.util.BoardValidator;
import com.sudoku.util.SmartHintGenerator;
import com.sudoku.util.SmartHintGenerator.HintInfo;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

@Service
public class GameService {

    private static final Logger log = LoggerFactory.getLogger(GameService.class);
    private static final int MAX_CACHED_GAMES = 300;

    private final GameRepository gameRepository;
    private final GameMapper gameMapper;
    private final UserService userService;
    private final PuzzleCache puzzleCache;

    private final Map<String, CachedGame> activeGames = Collections.synchronizedMap(
            new LinkedHashMap<String, CachedGame>(64, 0.75f, true) {
                @Override
                protected boolean removeEldestEntry(Map.Entry<String, CachedGame> eldest) {
                    if (size() <= MAX_CACHED_GAMES) {
                        return false;
                    }
                    // Evict cleanly; if dirty, trigger one final flush outside cache lock
                    CachedGame evicted = eldest.getValue();
                    if (evicted != null) {
                        scheduleFlush(eldest.getKey(), evicted);
                    }
                    return true;
                }
            });

    private final Set<String> queuedForFlush = ConcurrentHashMap.newKeySet();
    private ExecutorService dbWriteExecutor;
    private volatile boolean asyncWriteEnabled = false;

    public GameService(
            PuzzleCache puzzleCache,
            GameMapper gameMapper,
            GameRepository gameRepository,
            UserService userService) {
        this.puzzleCache = puzzleCache;
        this.gameMapper = gameMapper;
        this.gameRepository = gameRepository;
        this.userService = userService;
    }

    @PostConstruct
    public void initAsyncWriter() {
        enableAsyncPersistence();
    }

    public synchronized void enableAsyncPersistence() {
        if (asyncWriteEnabled && dbWriteExecutor != null && !dbWriteExecutor.isShutdown()) {
            return;
        }
        this.dbWriteExecutor = Executors.newSingleThreadExecutor(runnable -> {
            Thread thread = new Thread(runnable, "game-db-writer");
            thread.setDaemon(true);
            return thread;
        });
        this.asyncWriteEnabled = true;
    }

    @PreDestroy
    public void shutdown() {
        flushAllDirtyGames();
        asyncWriteEnabled = false;
        if (dbWriteExecutor != null) {
            dbWriteExecutor.shutdown();
            try {
                if (!dbWriteExecutor.awaitTermination(5, TimeUnit.SECONDS)) {
                    dbWriteExecutor.shutdownNow();
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                dbWriteExecutor.shutdownNow();
            }
        }
    }

    @Transactional
    public GameState createGame(String difficulty, Long userId) {
        PuzzleCache.PuzzlePair generated = puzzleCache.get(Difficulty.fromString(difficulty));
        int[][] solution = BoardUtils.copyBoard(generated.getSolution());
        int[][] puzzle = BoardUtils.copyBoard(generated.getPuzzle());
        long now = System.currentTimeMillis();

        Game game = new Game();
        game.setGameId(generateGameId());
        game.setUserId(userId != null ? userId : 0L);
        game.setDifficulty(difficulty);
        game.setPuzzleJson(gameMapper.serializeBoard(puzzle));
        game.setCurrentBoardJson(gameMapper.serializeBoard(BoardUtils.copyBoard(puzzle)));
        game.setSolutionJson(gameMapper.serializeBoard(solution));
        game.setMistakes(0);
        game.setTimeElapsed(0L);
        game.setTimerRunning(true);
        game.setLastResumedAt(now);
        game.setHintsUsed(0);
        game.setStartTime(now);
        game.setStatus(GameStatus.IN_PROGRESS);
        game.setMoveHistoryJson("[]");

        gameRepository.save(game);
        GameState state = gameMapper.toGameState(game);
        if (state != null) {
            activeGames.put(state.getGameId(), new CachedGame(copyGameState(state), false));
        }
        return withTime(state);
    }

    public GameState getGameState(String gameId) {
        CachedGame entry = getOrLoadCachedGame(gameId);
        synchronized (entry.lock) {
            return withTime(copyGameState(entry.state));
        }
    }

    public boolean gameExists(String gameId) {
        if (activeGames.containsKey(gameId)) {
            return true;
        }
        return gameRepository.existsByGameId(gameId);
    }

    @Transactional
    public GameState makeMove(String gameId, int row, int col, int value) {
        CachedGame entry = getOrLoadCachedGame(gameId);
        GameState responseSnapshot;
        boolean completedNow;

        synchronized (entry.lock) {
            GameState state = entry.state;
            commitElapsed(state);

            if (!state.isTimerRunning()) {
                throw new IllegalArgumentException("Timer is paused. Resume the game to make a move.");
            }
            validateMove(state, row, col, value);
            state.setHint(null);

            int previousValue = state.getCurrentBoard()[row][col];
            if (previousValue == value) {
                return withTime(copyGameState(state));
            }
            state.getCurrentBoard()[row][col] = value;
            boolean incrementedMistake = false;

            if (value != 0 && state.getPuzzle()[row][col] == 0) {
                boolean isWrong = !BoardValidator.isValid(state.getCurrentBoard(), row, col, value)
                        || state.getSolution()[row][col] != value;

                if (isWrong) {
                    state.setMistakes(state.getMistakes() + 1);
                    incrementedMistake = true;
                }
            }

            state.addMoveToHistory(new MoveHistory(row, col, previousValue, value, incrementedMistake));

            boolean newBestTime = false;
            if (state.getMistakes() >= GameConstants.MAX_MISTAKES) {
                state.setCompleted(true);
                state.setOutcome("LOST");
                state.setTimerRunning(false);
                if (state.getUserId() != null && state.getUserId() > 0) {
                    userService.incrementGamesPlayed(state.getUserId());
                }
            } else if (isBoardComplete(state.getCurrentBoard(), state.getSolution())) {
                state.setCompleted(true);
                state.setOutcome("WON");
                state.setTimerRunning(false);
                if (state.getUserId() != null && state.getUserId() > 0) {
                    userService.incrementGamesPlayed(state.getUserId());
                    newBestTime = userService.recordWin(
                            state.getUserId(),
                            state.getDifficulty(),
                            state.getTimeElapsed() / 1000);
                }
            }
            state.setNewBestTime(newBestTime);

            completedNow = state.isCompleted();
            entry.dirty = true;
            responseSnapshot = copyGameState(state);
        }

        if (completedNow || !asyncWriteEnabled) {
            flushEntrySync(gameId, entry);
            if (completedNow) {
                activeGames.remove(gameId);
            }
        } else {
            scheduleFlush(gameId, entry);
        }

        return withTime(responseSnapshot);
    }

    @Transactional
    public GameState undoMove(String gameId) {
        CachedGame entry = getOrLoadCachedGame(gameId);
        GameState responseSnapshot;

        synchronized (entry.lock) {
            GameState state = entry.state;
            commitElapsed(state);

            if (state.isCompleted()) {
                throw new GameExceptions.Completed("Cannot undo - game is completed");
            }
            state.setHint(null);
            MoveHistory lastMove = state.popLastMove();
            if (lastMove == null) {
                throw new GameExceptions.NoMovesToUndo();
            }

            state.getCurrentBoard()[lastMove.getRow()][lastMove.getCol()] = lastMove.getPreviousValue();
            entry.dirty = true;
            responseSnapshot = copyGameState(state);
        }

        persistOrSchedule(gameId, entry);
        return withTime(responseSnapshot);
    }

    @Transactional
    public HintInfo getHint(String gameId) {
        CachedGame entry = getOrLoadCachedGame(gameId);
        HintInfo hint;

        synchronized (entry.lock) {
            GameState state = entry.state;
            commitElapsed(state);

            if (state.isCompleted()) {
                throw new GameExceptions.Completed();
            }
            if (state.getHintsUsed() >= GameConstants.MAX_HINTS) {
                throw new GameExceptions.HintNotAvailable("No hints left for this game");
            }

            int[][] hintBoard = buildHintSearchBoard(state);
            hint = SmartHintGenerator.getHint(hintBoard);

            if (hint == null || hint.value != state.getSolution()[hint.row][hint.col]) {
                for (int i = 0; i < GameConstants.GRID_SIZE; i++) {
                    for (int j = 0; j < GameConstants.GRID_SIZE; j++) {
                        if (hintBoard[i][j] == 0) {
                            hint = new HintInfo(
                                    i,
                                    j,
                                    state.getSolution()[i][j],
                                    "Fallback Reveal",
                                    "No single-cell strategy found, so this cell is safely revealed as "
                                            + state.getSolution()[i][j] + ".");
                            break;
                        }
                    }
                    if (hint != null) break;
                }
            }
            if (hint == null) {
                throw new GameExceptions.HintNotAvailable();
            }

            state.setHintsUsed(state.getHintsUsed() + 1);
            Map<String, Object> activeHint = new LinkedHashMap<>();
            activeHint.put("row", hint.row);
            activeHint.put("col", hint.col);
            activeHint.put("value", hint.value);
            activeHint.put("strategy", hint.strategy);
            activeHint.put("explanation", hint.explanation);
            state.setHint(activeHint);
            entry.dirty = true;
            hint.hintsUsed = state.getHintsUsed();
        }

        persistOrSchedule(gameId, entry);
        return hint;
    }

    @Transactional
    public GameState pauseTimer(String gameId) {
        CachedGame entry = getOrLoadCachedGame(gameId);
        GameState responseSnapshot;
        boolean changed = false;

        synchronized (entry.lock) {
            GameState state = entry.state;
            if (!state.isCompleted() && state.isTimerRunning()) {
                commitElapsed(state);
                state.setTimerRunning(false);
                entry.dirty = true;
                changed = true;
            }
            responseSnapshot = copyGameState(state);
        }

        if (changed) {
            persistOrSchedule(gameId, entry);
        }
        return withTime(responseSnapshot);
    }

    @Transactional
    public GameState resumeTimer(String gameId) {
        CachedGame entry = getOrLoadCachedGame(gameId);
        GameState responseSnapshot;
        boolean changed = false;

        synchronized (entry.lock) {
            GameState state = entry.state;
            if (!state.isCompleted() && !state.isTimerRunning()) {
                state.setLastResumedAt(System.currentTimeMillis());
                state.setTimerRunning(true);
                entry.dirty = true;
                changed = true;
            }
            responseSnapshot = copyGameState(state);
        }

        if (changed) {
            persistOrSchedule(gameId, entry);
        }
        return withTime(responseSnapshot);
    }

    @Transactional
    public GameState clearHint(String gameId) {
        CachedGame entry = getOrLoadCachedGame(gameId);
        GameState responseSnapshot;

        synchronized (entry.lock) {
            GameState state = entry.state;
            commitElapsed(state);
            state.setHint(null);
            entry.dirty = true;
            responseSnapshot = copyGameState(state);
        }

        persistOrSchedule(gameId, entry);
        return withTime(responseSnapshot);
    }

    public boolean validateSolution(String gameId) {
        CachedGame entry = getOrLoadCachedGame(gameId);
        synchronized (entry.lock) {
            return isBoardComplete(entry.state.getCurrentBoard(), entry.state.getSolution());
        }
    }

    @Transactional
    public GameState saveNotes(String gameId, List<List<List<Integer>>> notes) {
        validateNotesGrid(notes);
        CachedGame cached = activeGames.get(gameId);
        if (cached != null) {
            GameState responseSnapshot;
            synchronized (cached.lock) {
                cached.state.setNotes(copyNotes(notes));
                cached.dirty = true;
                responseSnapshot = copyGameState(cached.state);
            }
            persistOrSchedule(gameId, cached);
            return withTime(responseSnapshot);
        }

        int updated = gameRepository.updateNotesByGameId(gameId, gameMapper.serializeNotesPublic(notes));
        if (updated == 0) {
            throw new GameExceptions.NotFound(gameId);
        }
        return getGameState(gameId);
    }

    @Transactional
    public void deleteGame(String gameId) {
        activeGames.remove(gameId);
        queuedForFlush.remove(gameId);
        gameRepository.deleteByGameId(gameId);
    }

    @Scheduled(fixedRate = 3600000)
    @Transactional
    public void cleanupExpiredGames() {
        cleanupOldGames(24);
    }

    @Transactional
    public void cleanupOldGames(long timeoutHours) {
        long cutoffEpochMs = Instant.now().minusSeconds(timeoutHours * 3600).toEpochMilli();
        synchronized (activeGames) {
            activeGames.entrySet().removeIf(e -> {
                CachedGame entry = e.getValue();
                return entry != null && entry.state != null && entry.state.getStartTime() < cutoffEpochMs;
            });
        }
        LocalDateTime cutoff = LocalDateTime.now().minusHours(timeoutHours);
        gameRepository.updateStatusForOldGames(GameStatus.IN_PROGRESS, GameStatus.LOST, cutoff);
    }

    public void flushAllDirtyGames() {
        List<Map.Entry<String, CachedGame>> entries;
        synchronized (activeGames) {
            entries = new ArrayList<>(activeGames.entrySet());
        }
        for (Map.Entry<String, CachedGame> e : entries) {
            flushEntrySync(e.getKey(), e.getValue());
        }
    }

    private void persistOrSchedule(String gameId, CachedGame entry) {
        if (!asyncWriteEnabled) {
            flushEntrySync(gameId, entry);
        } else {
            scheduleFlush(gameId, entry);
        }
    }

    private void scheduleFlush(String gameId, CachedGame entry) {
        if (dbWriteExecutor == null || dbWriteExecutor.isShutdown()) {
            flushEntrySync(gameId, entry);
            return;
        }
        if (!queuedForFlush.add(gameId)) {
            return;
        }
        dbWriteExecutor.execute(() -> {
            queuedForFlush.remove(gameId);
            flushEntrySync(gameId, entry);
        });
    }

    private void flushEntrySync(String gameId, CachedGame entry) {
        if (entry == null) {
            return;
        }
        GameState snapshot;
        synchronized (entry.lock) {
            if (!entry.dirty) {
                return;
            }
            snapshot = copyGameState(entry.state);
            entry.dirty = false;
        }

        try {
            Game game = loadGame(gameId);
            gameMapper.updateEntity(game, snapshot);
            gameRepository.save(game);
        } catch (RuntimeException ex) {
            synchronized (entry.lock) {
                entry.dirty = true;
            }
            if (asyncWriteEnabled) {
                log.warn("Background save deferred for game {}: {}", gameId, ex.getMessage());
            } else {
                throw ex;
            }
        }
    }

    private CachedGame getOrLoadCachedGame(String gameId) {
        CachedGame cached = activeGames.get(gameId);
        if (cached != null) {
            return cached;
        }
        GameState loaded = gameMapper.toGameState(loadGame(gameId));
        CachedGame fresh = new CachedGame(loaded, false);
        synchronized (activeGames) {
            CachedGame existing = activeGames.get(gameId);
            if (existing != null) {
                return existing;
            }
            if (!loaded.isCompleted()) {
                activeGames.put(gameId, fresh);
            }
            return fresh;
        }
    }

    private GameState copyGameState(GameState src) {
        if (src == null) {
            return null;
        }
        GameState copy = new GameState();
        copy.setGameId(src.getGameId());
        copy.setUserId(src.getUserId());
        copy.setDifficulty(src.getDifficulty());
        copy.setPuzzle(BoardUtils.copyBoard(src.getPuzzle()));
        copy.setCurrentBoard(BoardUtils.copyBoard(src.getCurrentBoard()));
        copy.setSolution(BoardUtils.copyBoard(src.getSolution()));
        copy.setMistakes(src.getMistakes());
        copy.setStartTime(src.getStartTime());
        copy.setCompleted(src.isCompleted());
        copy.setOutcome(src.getOutcome());
        copy.setNewBestTime(src.isNewBestTime());
        copy.setTimeElapsed(src.getTimeElapsed());
        copy.setTimeSeconds(src.getTimeSeconds());
        copy.setTimerRunning(src.isTimerRunning());
        copy.setLastResumedAt(src.getLastResumedAt());
        copy.setHintsUsed(src.getHintsUsed());
        copy.setNotes(copyNotes(src.getNotes()));
        copy.setHint(src.getHint() != null ? new LinkedHashMap<>(src.getHint()) : null);
        if (src.getMoveHistory() != null) {
            List<MoveHistory> historyCopy = new ArrayList<>(src.getMoveHistory().size());
            for (MoveHistory m : src.getMoveHistory()) {
                historyCopy.add(new MoveHistory(
                        m.getRow(),
                        m.getCol(),
                        m.getPreviousValue(),
                        m.getNewValue(),
                        m.isIncrementedMistakeCounter()));
            }
            copy.setMoveHistory(historyCopy);
        }
        return copy;
    }

    private List<List<List<Integer>>> copyNotes(List<List<List<Integer>>> notes) {
        if (notes == null) {
            return null;
        }
        List<List<List<Integer>>> copy = new ArrayList<>(notes.size());
        for (List<List<Integer>> row : notes) {
            List<List<Integer>> rowCopy = new ArrayList<>(row.size());
            for (List<Integer> cell : row) {
                rowCopy.add(cell != null ? new ArrayList<>(cell) : new ArrayList<>());
            }
            copy.add(rowCopy);
        }
        return copy;
    }

    private void validateNotesGrid(List<List<List<Integer>>> notes) {
        if (notes == null || notes.size() != GameConstants.GRID_SIZE) {
            throw new IllegalArgumentException("Notes grid must have 9 rows");
        }
        for (List<List<Integer>> row : notes) {
            if (row == null || row.size() != GameConstants.GRID_SIZE) {
                throw new IllegalArgumentException("Each notes row must have 9 cells");
            }
            for (List<Integer> cellNotes : row) {
                if (cellNotes == null || cellNotes.size() > GameConstants.GRID_SIZE) {
                    throw new IllegalArgumentException("Cell notes cannot exceed 9 digits");
                }
                for (Integer digit : cellNotes) {
                    if (digit == null || digit < 1 || digit > GameConstants.GRID_SIZE) {
                        throw new IllegalArgumentException("Note digits must be between 1 and 9");
                    }
                }
            }
        }
    }

    private int[][] buildHintSearchBoard(GameState state) {
        int[][] cleanBoard = BoardUtils.copyBoard(state.getCurrentBoard());
        int[][] puzzle = state.getPuzzle();
        int[][] solution = state.getSolution();
        if (puzzle == null || solution == null) {
            return cleanBoard;
        }
        for (int r = 0; r < GameConstants.GRID_SIZE; r++) {
            for (int c = 0; c < GameConstants.GRID_SIZE; c++) {
                if (puzzle[r][c] == 0 && cleanBoard[r][c] != 0 && cleanBoard[r][c] != solution[r][c]) {
                    cleanBoard[r][c] = 0;
                }
            }
        }
        return cleanBoard;
    }

    private Game loadGame(String gameId) {
        return gameRepository.findByGameId(gameId)
                .orElseThrow(() -> new GameExceptions.NotFound(gameId));
    }

    private void validateMove(GameState game, int row, int col, int value) {
        if (game.isCompleted())
            throw new GameExceptions.Completed();
        if (game.getPuzzle()[row][col] != 0)
            throw new IllegalArgumentException("Cannot modify original puzzle clue");
    }

    private boolean isBoardComplete(int[][] currentBoard, int[][] solution) {
        for (int i = 0; i < GameConstants.GRID_SIZE; i++)
            for (int j = 0; j < GameConstants.GRID_SIZE; j++)
                if (currentBoard[i][j] == 0 || currentBoard[i][j] != solution[i][j])
                    return false;
        return true;
    }

    private void commitElapsed(GameState state) {
        long now = System.currentTimeMillis();
        if (state.isTimerRunning()) {
            long activeTime = Math.max(0, now - state.getLastResumedAt());
            state.setTimeElapsed(state.getTimeElapsed() + activeTime);
        }
        state.setLastResumedAt(now);
    }

    private GameState withTime(GameState state) {
        long elapsed = state.getTimeElapsed();
        if (state.isTimerRunning()) {
            elapsed += Math.max(0, System.currentTimeMillis() - state.getLastResumedAt());
        }
        state.setTimeSeconds(elapsed / 1000);
        return state;
    }

    private String generateGameId() {
        return UUID.randomUUID().toString().substring(0, 8);
    }

    private static final class CachedGame {
        private final Object lock = new Object();
        private final GameState state;
        private boolean dirty;

        private CachedGame(GameState state, boolean dirty) {
            this.state = state;
            this.dirty = dirty;
        }
    }
}
