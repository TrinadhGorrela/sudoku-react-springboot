package com.sudoku.dto.request;

import lombok.Data;

@Data
public class MoveRequest {
    private int row;
    private int col;
    private int value;
}