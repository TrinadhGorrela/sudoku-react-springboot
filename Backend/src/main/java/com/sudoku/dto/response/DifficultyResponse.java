package com.sudoku.dto.response;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class DifficultyResponse {
    private String value;
    private String label;
    private int cellsToRemove;
}
