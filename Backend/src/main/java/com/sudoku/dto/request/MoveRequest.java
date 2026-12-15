package com.sudoku.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.Data;

@Data
public class MoveRequest {
    @Min(value = 0, message = "Row must be at least 0")
    @Max(value = 8, message = "Row must be at most 8")
    private int row;

    @Min(value = 0, message = "Column must be at least 0")
    @Max(value = 8, message = "Column must be at most 8")
    private int col;

    @Min(value = 0, message = "Value must be at least 0")
    @Max(value = 9, message = "Value must be at most 9")
    private int value;
}