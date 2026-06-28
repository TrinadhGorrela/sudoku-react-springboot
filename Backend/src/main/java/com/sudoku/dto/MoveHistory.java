package com.sudoku.dto;

import lombok.Data;

@Data
public class MoveHistory {
    private int row;
    private int col;
    private int previousValue;
    private int newValue;
    private long timestamp;
    private boolean incrementedMistakeCounter;

    public MoveHistory(int row, int col, int previousValue, int newValue, boolean incrementedMistakeCounter) {
        this.row = row;
        this.col = col;
        this.previousValue = previousValue;
        this.newValue = newValue;
        this.timestamp = System.currentTimeMillis();
        this.incrementedMistakeCounter = incrementedMistakeCounter;
    }
}