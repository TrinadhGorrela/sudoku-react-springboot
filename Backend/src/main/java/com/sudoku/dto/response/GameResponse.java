package com.sudoku.dto.response;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import com.sudoku.constants.GameConstants;
import com.sudoku.model.GameState;
import lombok.Data;

@Data
public class GameResponse {
    private String gameId;
    private int[][] puzzle;
    private int[][] currentBoard;
    private String difficulty;
    private int mistakes;
    private long timeSeconds;
    private boolean timerRunning;
    private int hintsUsed;
    private boolean completed;
    private String outcome;
    private boolean newBestTime;
    private Boolean correct;
    private List<int[]> wrongCells;
    private List<List<List<Integer>>> notes;
    private Map<String, Object> hint;

    public GameResponse(GameState gameState) {
        this.gameId = gameState.getGameId();
        this.puzzle = gameState.getPuzzle();
        this.currentBoard = gameState.getCurrentBoard();
        this.difficulty = gameState.getDifficulty();
        this.mistakes = gameState.getMistakes();
        this.timeSeconds = gameState.getTimeSeconds();
        this.timerRunning = gameState.isTimerRunning();
        this.hintsUsed = gameState.getHintsUsed();
        this.completed = gameState.isCompleted();
        this.outcome = gameState.getOutcome();
        this.newBestTime = gameState.isNewBestTime();
        this.notes = gameState.getNotes();
        this.hint = gameState.getHint();
        this.wrongCells = findWrongCells(gameState);
    }

    private List<int[]> findWrongCells(GameState gameState) {
        List<int[]> cells = new ArrayList<>();
        int[][] board = gameState.getCurrentBoard();
        int[][] solution = gameState.getSolution();
        int[][] puzzle = gameState.getPuzzle();
        if (board == null || solution == null || puzzle == null) {
            return cells;
        }
        for (int r = 0; r < GameConstants.GRID_SIZE; r++) {
            for (int c = 0; c < GameConstants.GRID_SIZE; c++) {
                if (puzzle[r][c] == 0 && board[r][c] != 0 && board[r][c] != solution[r][c]) {
                    cells.add(new int[] { r, c });
                }
            }
        }
        return cells;
    }
}

