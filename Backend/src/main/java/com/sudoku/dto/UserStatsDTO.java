package com.sudoku.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserStatsDTO {
    private Long userId;
    private String username;
    private String userType;
    private Integer totalGamesPlayed;
    private Integer gamesWon;
    private Long bestTimeEasy;
    private Long bestTimeMedium;
    private Long bestTimeHard;
    private Long bestTimeExpert;
    private Long bestTimeMaster;
    private Long bestTimeExtreme;
}