package com.sudoku;

import com.sudoku.constants.GameConstants;
import com.sudoku.model.GameState;
import com.sudoku.model.MoveHistory;
import com.sudoku.dto.response.GameResponse;
import com.sudoku.entity.Game;
import com.sudoku.enums.Difficulty;
import com.sudoku.exception.GameExceptions;
import com.sudoku.mapper.GameMapper;
import com.sudoku.repository.GameRepository;
import com.sudoku.service.GameService;
import com.sudoku.service.PuzzleCache;
import com.sudoku.service.UserService;
import com.sudoku.util.BoardUtils;
import com.sudoku.util.BoardValidator;
import com.sudoku.util.CompletedBoardGenerator;
import com.sudoku.util.PuzzleGenerator;
import com.sudoku.util.PuzzleTransformer;
import com.sudoku.util.SmartHintGenerator;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SudokuLogicTests {

    @Mock
    private GameRepository gameRepository;

    @Mock
    private GameMapper gameMapper;

    @Mock
    private UserService userService;

    @Mock
    private PuzzleCache puzzleCache;

    @InjectMocks
    private GameService gameService;

    @Test
    void difficultyRulesComeFromOnePlace() {
        assertEquals(35, Difficulty.EASY.getCellsToRemove());
        assertEquals(70, Difficulty.EXTREME.getCellsToRemove());
        assertEquals("Extreme", Difficulty.EXTREME.getLabel());
        assertEquals(6, Difficulty.options().size());
    }

    @Test
    void boardValidatorRejectsDuplicates() {
        int[][] board = CompletedBoardGenerator.puzzle();
        int existing = board[0][0];
        assertFalse(BoardValidator.isValid(board, 1, 1, existing));
        assertTrue(BoardValidator.isValid(board, 0, 0, 0));
    }

    @Test
    void generatedPuzzleHasUniqueSolution() {
        int[][] solution = CompletedBoardGenerator.puzzle();
        int[][] puzzle = PuzzleGenerator.generatePuzzle(solution, Difficulty.EASY.getValue());

        long blanks = Arrays.stream(puzzle).flatMapToInt(Arrays::stream).filter(value -> value == 0).count();
        assertTrue(blanks >= 30, "Expected a reasonable number of blanks");
        assertTrue(PuzzleGenerator.hasUniqueSolution(puzzle));
    }

    @Test
    void hintGeneratorFindsTheMissingCell() {
        int[][] solution = CompletedBoardGenerator.puzzle();
        int[][] board = BoardUtils.copyBoard(solution);
        board[0][0] = 0;

        SmartHintGenerator.HintInfo hint = SmartHintGenerator.getHint(board);

        assertNotNull(hint);
        assertEquals(0, hint.row);
        assertEquals(0, hint.col);
        assertEquals(solution[0][0], hint.value);
    }

    @Test
    void gameResponseReportsWrongCellsWithoutExposingSolution() {
        int[][] solution = CompletedBoardGenerator.puzzle();
        int[][] puzzle = BoardUtils.copyBoard(solution);
        puzzle[0][0] = 0;
        int[][] board = BoardUtils.copyBoard(puzzle);
        board[0][0] = solution[0][0] == 9 ? 1 : solution[0][0] + 1;

        GameState state = state(puzzle, board, solution);
        GameResponse response = new GameResponse(state);

        assertEquals(List.of(List.of(0, 0)), response.getWrongCells().stream()
                .map(cell -> List.of(cell[0], cell[1]))
                .toList());
        assertTrue(Arrays.stream(GameResponse.class.getDeclaredFields())
                .noneMatch(field -> field.getName().equals("solution")));
    }

    @Test
    void wrongMoveIsJudgedByBackend() {
        int[][] solution = CompletedBoardGenerator.puzzle();
        int[][] puzzle = BoardUtils.copyBoard(solution);
        puzzle[0][0] = 0;
        GameState state = state(puzzle, BoardUtils.copyBoard(puzzle), solution);
        int wrongValue = solution[0][0] == 9 ? 1 : solution[0][0] + 1;

        stubGame(state);

        GameResponse result = new GameResponse(gameService.makeMove("g1", 0, 0, wrongValue));

        assertEquals(1, result.getMistakes());
        assertFalse(result.isCompleted());
        assertEquals(List.of(List.of(0, 0)), result.getWrongCells().stream()
                .map(cell -> List.of(cell[0], cell[1]))
                .toList());
        verify(gameRepository).save(any(Game.class));
    }

    @Test
    void solvingBoardCompletesGameAndStopsTimer() {
        int[][] solution = CompletedBoardGenerator.puzzle();
        int[][] puzzle = BoardUtils.copyBoard(solution);
        puzzle[0][0] = 0;
        GameState state = state(puzzle, BoardUtils.copyBoard(puzzle), solution);
        state.setUserId(null);

        stubGame(state);

        GameResponse result = new GameResponse(gameService.makeMove("g1", 0, 0, solution[0][0]));

        assertTrue(result.isCompleted());
        assertEquals("WON", result.getOutcome());
        assertFalse(result.isNewBestTime());
        assertFalse(result.isTimerRunning());
        assertTrue(result.getWrongCells().isEmpty());
    }

    @Test
    void thirdMistakeEndsGameAsLoss() {
        int[][] solution = CompletedBoardGenerator.puzzle();
        int[][] puzzle = BoardUtils.copyBoard(solution);
        puzzle[0][0] = 0;
        GameState state = state(puzzle, BoardUtils.copyBoard(puzzle), solution);
        state.setMistakes(GameConstants.MAX_MISTAKES - 1);
        int wrongValue = solution[0][0] == 9 ? 1 : solution[0][0] + 1;

        stubGame(state);

        GameResponse result = new GameResponse(gameService.makeMove("g1", 0, 0, wrongValue));

        assertTrue(result.isCompleted());
        assertEquals("LOST", result.getOutcome());
        assertFalse(result.isTimerRunning());
        assertEquals(GameConstants.MAX_MISTAKES, result.getMistakes());
    }

    @Test
    void undoDoesNotRollBackMistake() {
        int[][] solution = CompletedBoardGenerator.puzzle();
        GameState state = state(BoardUtils.copyBoard(solution), BoardUtils.copyBoard(solution), solution);
        state.setMistakes(1);
        state.addMoveToHistory(new MoveHistory(0, 0, 0, solution[0][0], true));
        state.getCurrentBoard()[0][0] = solution[0][0];

        stubGame(state);

        GameResponse result = new GameResponse(gameService.undoMove("g1"));

        assertEquals(1, result.getMistakes());
        assertEquals(0, state.getCurrentBoard()[0][0]);
    }

    @Test
    void hintLimitIsEnforcedByBackend() {
        int[][] solution = CompletedBoardGenerator.puzzle();
        int[][] board = BoardUtils.copyBoard(solution);
        board[0][0] = 0;
        GameState state = state(BoardUtils.copyBoard(board), board, solution);
        stubGame(state);

        for (int i = 0; i < 3; i++) {
            assertEquals(i + 1, gameService.getHint("g1").hintsUsed);
        }

        assertThrows(GameExceptions.HintNotAvailable.class, () -> gameService.getHint("g1"));
        assertEquals(3, state.getHintsUsed());
        assertNotNull(state.getHint());
    }

    @Test
    void puzzleTransformerPreservesValidityAndUniqueness() {
        int[][] solution = CompletedBoardGenerator.puzzle();
        int[][] puzzle = PuzzleGenerator.generatePuzzle(solution, Difficulty.MEDIUM.getValue());
        long originalBlanks = Arrays.stream(puzzle).flatMapToInt(Arrays::stream).filter(v -> v == 0).count();

        PuzzleTransformer.TransformedPair transformed = PuzzleTransformer.transform(puzzle, solution);

        long transformedBlanks = Arrays.stream(transformed.puzzle()).flatMapToInt(Arrays::stream)
                .filter(v -> v == 0).count();
        assertEquals(originalBlanks, transformedBlanks);
        for (int r = 0; r < GameConstants.GRID_SIZE; r++) {
            for (int c = 0; c < GameConstants.GRID_SIZE; c++) {
                int solVal = transformed.solution()[r][c];
                assertTrue(solVal >= 1 && solVal <= GameConstants.GRID_SIZE);
                assertTrue(BoardValidator.isValid(transformed.solution(), r, c, solVal));
                int pVal = transformed.puzzle()[r][c];
                if (pVal != 0) {
                    assertEquals(solVal, pVal);
                }
            }
        }
        assertTrue(PuzzleGenerator.hasUniqueSolution(transformed.puzzle()));
    }

    @Test
    void puzzleBankLoadsAllDifficultiesAndProducesDistinctGames() {
        PuzzleCache bank = new PuzzleCache();
        for (Difficulty diff : Difficulty.values()) {
            assertEquals(30, bank.getSeedCount(diff), "Expected 30 seeds for " + diff);
            PuzzleCache.PuzzlePair pair = bank.get(diff);
            assertNotNull(pair.getPuzzle());
            assertNotNull(pair.getSolution());
            for (int r = 0; r < GameConstants.GRID_SIZE; r++) {
                for (int c = 0; c < GameConstants.GRID_SIZE; c++) {
                    int solVal = pair.getSolution()[r][c];
                    assertTrue(BoardValidator.isValid(pair.getSolution(), r, c, solVal));
                    int pVal = pair.getPuzzle()[r][c];
                    if (pVal != 0) {
                        assertEquals(solVal, pVal);
                    }
                }
            }
        }

        PuzzleCache.PuzzlePair first = bank.get(Difficulty.MEDIUM);
        PuzzleCache.PuzzlePair second = bank.get(Difficulty.MEDIUM);
        assertFalse(Arrays.deepEquals(first.getSolution(), second.getSolution()));
    }

    @Test
    void activeGameCacheAvoidsRepeatedDeserialization() {
        int[][] solution = CompletedBoardGenerator.puzzle();
        int[][] puzzle = BoardUtils.copyBoard(solution);
        puzzle[0][0] = 0;
        GameState state = state(puzzle, BoardUtils.copyBoard(puzzle), solution);
        Game game = new Game();
        when(gameRepository.findByGameId("g1")).thenReturn(Optional.of(game));
        when(gameMapper.toGameState(game)).thenReturn(state);

        gameService.getGameState("g1");
        gameService.getGameState("g1");
        gameService.makeMove("g1", 0, 0, solution[0][0] == 9 ? 1 : solution[0][0] + 1);

        verify(gameMapper, times(1)).toGameState(game);
    }

    @Test
    void asyncPersistenceFlushesOnShutdownAndSavesSynchronouslyOnWin() {
        int[][] solution = CompletedBoardGenerator.puzzle();
        int[][] puzzle = BoardUtils.copyBoard(solution);
        puzzle[0][0] = 0;
        puzzle[0][1] = 0;
        GameState state = state(puzzle, BoardUtils.copyBoard(puzzle), solution);
        state.setUserId(null);
        Game game = new Game();
        when(gameRepository.findByGameId("g1")).thenReturn(Optional.of(game));
        when(gameMapper.toGameState(game)).thenReturn(state);

        gameService.enableAsyncPersistence();
        gameService.makeMove("g1", 0, 0, solution[0][0]);
        gameService.shutdown();
        verify(gameRepository, atLeastOnce()).save(any(Game.class));

        GameResponse winResult = new GameResponse(gameService.makeMove("g1", 0, 1, solution[0][1]));
        assertTrue(winResult.isCompleted());
        assertEquals("WON", winResult.getOutcome());
        verify(gameRepository, times(2)).save(any(Game.class));
    }

    private void stubGame(GameState state) {
        Game game = new Game();
        when(gameRepository.findByGameId("g1")).thenReturn(Optional.of(game));
        when(gameMapper.toGameState(game)).thenReturn(state);
    }

    private GameState state(int[][] puzzle, int[][] board, int[][] solution) {
        GameState state = new GameState();
        state.setGameId("g1");
        state.setUserId(0L);
        state.setDifficulty(Difficulty.MEDIUM.getValue());
        state.setPuzzle(puzzle);
        state.setCurrentBoard(board);
        state.setSolution(solution);
        state.setMistakes(0);
        state.setTimeElapsed(0L);
        state.setTimerRunning(true);
        state.setLastResumedAt(System.currentTimeMillis());
        state.setHintsUsed(0);
        state.setOutcome("IN_PROGRESS");
        return state;
    }
}

