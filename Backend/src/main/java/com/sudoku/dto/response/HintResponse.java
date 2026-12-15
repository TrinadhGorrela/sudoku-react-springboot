package com.sudoku.dto.response;

import com.sudoku.constants.GameConstants;
import com.sudoku.util.SmartHintGenerator;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class HintResponse {
    private int row;
    private int col;
    private int value;
    private String strategy;
    private String explanation;
    private int hintsUsed;
    private int maxHints;

    public HintResponse(SmartHintGenerator.HintInfo hintInfo) {
        this.row = hintInfo.row;
        this.col = hintInfo.col;
        this.value = hintInfo.value;
        this.strategy = hintInfo.strategy;
        this.explanation = hintInfo.explanation;
        this.hintsUsed = hintInfo.hintsUsed;
        this.maxHints = GameConstants.MAX_HINTS;
    }
}