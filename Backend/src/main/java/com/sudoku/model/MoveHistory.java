package com.sudoku.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class MoveHistory {
    private int row;
    private int col;
    private int previousValue;
    private int newValue;
    private boolean incrementedMistakeCounter;
}
