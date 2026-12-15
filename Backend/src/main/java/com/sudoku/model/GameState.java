package com.sudoku.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.sudoku.constants.GameConstants;
import lombok.Data;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Data
public class GameState {
    @JsonProperty("gameId")
    private String gameId;

    @JsonProperty("userId")
    private Long userId;

    @JsonProperty("puzzle")
    private int[][] puzzle;

    @JsonProperty("currentBoard")
    private int[][] currentBoard;

    @JsonProperty("solution")
    private int[][] solution;

    @JsonProperty("difficulty")
    private String difficulty;

    @JsonProperty("mistakes")
    private int mistakes;

    @JsonProperty("startTime")
    private long startTime;

    @JsonProperty("completed")
    private boolean completed;

    @JsonProperty("outcome")
    private String outcome = "IN_PROGRESS";

    @JsonProperty("newBestTime")
    private boolean newBestTime;

    @JsonProperty("timeElapsed")
    private long timeElapsed;

    @JsonProperty("timeSeconds")
    private long timeSeconds;

    @JsonProperty("timerRunning")
    private boolean timerRunning;

    @JsonProperty("lastResumedAt")
    private long lastResumedAt;

    @JsonProperty("hintsUsed")
    private int hintsUsed;

    @JsonProperty("notes")
    private List<List<List<Integer>>> notes;

    @JsonProperty("hint")
    private Map<String, Object> hint;

    private List<MoveHistory> moveHistory = new ArrayList<>();

    public GameState() {
        this.notes = new ArrayList<>();
        for (int i = 0; i < GameConstants.GRID_SIZE; i++) {
            List<List<Integer>> row = new ArrayList<>();
            for (int j = 0; j < GameConstants.GRID_SIZE; j++) {
                row.add(new ArrayList<>());
            }
            notes.add(row);
        }
    }

    public void addMoveToHistory(MoveHistory move) {
        this.moveHistory.add(move);
    }

    public MoveHistory popLastMove() {
        if (moveHistory.isEmpty()) {
            return null;
        }
        return moveHistory.remove(moveHistory.size() - 1);
    }

    public boolean hasMovesToUndo() {
        return !moveHistory.isEmpty();
    }
}
