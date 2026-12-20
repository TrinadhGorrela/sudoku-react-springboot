package com.sudoku.service;

import com.sudoku.constants.GameConstants;
import com.sudoku.model.GameState;
import com.sudoku.model.MoveHistory;
import com.sudoku.entity.Game;
import com.sudoku.enums.Difficulty;
import com.sudoku.enums.GameStatus;
import com.sudoku.exception.GameExceptions;
import com.sudoku.mapper.GameMapper;
import com.sudoku.repository.GameRepository;
import com.sudoku.util.BoardUtils;
import com.sudoku.util.BoardValidator;
import com.sudoku.util.SmartHintGenerator;
import com.sudoku.util.SmartHintGenerator.HintInfo;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class GameService {

    private final GameRepository gameRepository;

    private final GameMapper gameMapper;

    private final UserService userService;

    private final PuzzleCache puzzleCache;

    public GameService(PuzzleCache puzzleCache, GameMapper gameMapper, GameRepository gameRepository, UserService userService) {
        this.puzzleCache = puzzleCache;
        this.gameMapper = gameMapper;
        this.gameRepository = gameRepository;
        this.userService = userService;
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
        return withTime(gameMapper.toGameState(game));
    }

    public GameState getGameState(String gameId) {
        return withTime(gameMapper.toGameState(loadGame(gameId)));
    }

    public boolean gameExists(String gameId) {
        return gameRepository.existsByGameId(gameId);
    }

    @Transactional
    public GameState makeMove(String gameId, int row, int col, int value) {
        Game game = loadGame(gameId);
        GameState state = gameMapper.toGameState(game);
        commitElapsed(state);

        if (!state.isTimerRunning()) {
            throw new IllegalArgumentException("Timer is paused. Resume the game to make a move.");
        }
        validateMove(state, row, col, value);
        state.setHint(null);

        int previousValue = state.getCurrentBoard()[row][col];
        if (previousValue == value) {
            return withTime(state);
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

        gameMapper.updateEntity(game, state);
        gameRepository.save(game);

        return withTime(state);
    }

    @Transactional
    public GameState undoMove(String gameId) {
        Game game = loadGame(gameId);
        GameState state = gameMapper.toGameState(game);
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

        gameMapper.updateEntity(game, state);
        gameRepository.save(game);

        return withTime(state);
    }

    @Transactional
    public HintInfo getHint(String gameId) {
        Game game = loadGame(gameId);
        GameState state = gameMapper.toGameState(game);
        commitElapsed(state);

        if (state.isCompleted()) {
            throw new GameExceptions.Completed();
        }
        if (state.getHintsUsed() >= GameConstants.MAX_HINTS) {
            throw new GameExceptions.HintNotAvailable("No hints left for this game");
        }

        int[][] hintBoard = buildHintSearchBoard(state);
        HintInfo hint = SmartHintGenerator.getHint(hintBoard);

        if (hint == null || hint.value != state.getSolution()[hint.row][hint.col]) {
            for (int i = 0; i < GameConstants.GRID_SIZE; i++) {
                for (int j = 0; j < GameConstants.GRID_SIZE; j++) {
                    if (hintBoard[i][j] == 0) {
                        hint = new HintInfo(i, j, state.getSolution()[i][j], "Fallback Reveal", "No single-cell strategy found, so this cell is safely revealed as " + state.getSolution()[i][j] + ".");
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

        gameMapper.updateEntity(game, state);
        gameRepository.save(game);
        hint.hintsUsed = state.getHintsUsed();

        return hint;
    }

    @Transactional
    public GameState pauseTimer(String gameId) {
        Game game = loadGame(gameId);
        GameState state = gameMapper.toGameState(game);

        if (!state.isCompleted() && state.isTimerRunning()) {
            commitElapsed(state);
            state.setTimerRunning(false);
            gameMapper.updateEntity(game, state);
            gameRepository.save(game);
        }

        return withTime(state);
    }

    @Transactional
    public GameState resumeTimer(String gameId) {
        Game game = loadGame(gameId);
        GameState state = gameMapper.toGameState(game);

        if (!state.isCompleted() && !state.isTimerRunning()) {
            state.setLastResumedAt(System.currentTimeMillis());
            state.setTimerRunning(true);
            gameMapper.updateEntity(game, state);
            gameRepository.save(game);
        }

        return withTime(state);
    }

    @Transactional
    public GameState clearHint(String gameId) {
        Game game = loadGame(gameId);
        GameState state = gameMapper.toGameState(game);
        commitElapsed(state);
        state.setHint(null);
        gameMapper.updateEntity(game, state);
        gameRepository.save(game);
        return withTime(state);
    }

    public boolean validateSolution(String gameId) {
        GameState state = gameMapper.toGameState(loadGame(gameId));
        return isBoardComplete(state.getCurrentBoard(), state.getSolution());
    }

    @Transactional
    public GameState saveNotes(String gameId, List<List<List<Integer>>> notes) {
        validateNotesGrid(notes);
        int updated = gameRepository.updateNotesByGameId(gameId, gameMapper.serializeNotesPublic(notes));
        if (updated == 0) {
            throw new GameExceptions.NotFound(gameId);
        }
        return getGameState(gameId);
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

    @Transactional
    public void deleteGame(String gameId) {
        gameRepository.deleteByGameId(gameId);
    }

    @Scheduled(fixedRate = 3600000)
    @Transactional
    public void cleanupExpiredGames() {
        cleanupOldGames(24);
    }

    @Transactional
    public void cleanupOldGames(long timeoutHours) {
        LocalDateTime cutoff = LocalDateTime.now().minusHours(timeoutHours);
        gameRepository.updateStatusForOldGames(GameStatus.IN_PROGRESS, GameStatus.LOST, cutoff);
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
}



