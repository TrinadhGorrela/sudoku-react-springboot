package com.sudoku.dto.response;

import java.util.List;
import com.sudoku.dto.GameState;
import lombok.Data;

@Data
public class GameResponse {
    private String gameId;
    private int[][] puzzle;
    private int[][] currentBoard;
    private int[][] solution;
    private String difficulty;
    private int mistakes;
    private boolean completed;
    private List<List<List<Integer>>> notes;

    public GameResponse(GameState gameState) {
        this.gameId = gameState.getGameId();
        this.puzzle = gameState.getPuzzle();
        this.currentBoard = gameState.getCurrentBoard();
        this.solution = gameState.getSolution();
        this.difficulty = gameState.getDifficulty();
        this.mistakes = gameState.getMistakes();
        this.completed = gameState.isCompleted();
        this.notes = gameState.getNotes();
    }
}