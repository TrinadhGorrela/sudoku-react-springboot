package com.sudoku.dto.response;

import lombok.Data;
import lombok.AllArgsConstructor;

@Data
@AllArgsConstructor
public class ValidationResponse {
    private boolean valid;
    private String message;
}