package com.sudoku.enums;

import com.sudoku.dto.response.DifficultyResponse;
import java.util.List;
import java.util.stream.Collectors;

public enum Difficulty {
    EASY("easy", "Easy", 35),
    MEDIUM("medium", "Medium", 45),
    HARD("hard", "Hard", 55),
    EXPERT("expert", "Expert", 60),
    MASTER("master", "Master", 65),
    EXTREME("extreme", "Extreme", 70);

    private final String value;
    private final String label;
    private final int cellsToRemove;

    Difficulty(String value, String label, int cellsToRemove) {
        this.value = value;
        this.label = label;
        this.cellsToRemove = cellsToRemove;
    }

    public String getValue() {
        return value;
    }

    public String getLabel() {
        return label;
    }

    public int getCellsToRemove() {
        return cellsToRemove;
    }

    public DifficultyResponse toResponse() {
        return new DifficultyResponse(name(), label, cellsToRemove);
    }

    public static List<DifficultyResponse> options() {
        return List.of(values()).stream()
                .map(Difficulty::toResponse)
                .collect(Collectors.toList());
    }

    public static Difficulty fromString(String text) {
        for (Difficulty difficulty : Difficulty.values()) {
            if (difficulty.value.equalsIgnoreCase(text) || difficulty.name().equalsIgnoreCase(text)) {
                return difficulty;
            }
        }

        return MEDIUM;
    }
}
