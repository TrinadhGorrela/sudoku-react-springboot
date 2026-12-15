package com.sudoku.mapper;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sudoku.constants.GameConstants;
import com.sudoku.model.GameState;
import com.sudoku.model.MoveHistory;
import com.sudoku.entity.Game;
import com.sudoku.enums.GameStatus;
import org.springframework.stereotype.Component;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
public class GameMapper {

    private final ObjectMapper objectMapper;

    public GameMapper(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public GameState toGameState(Game game) {
        GameState state = new GameState();
        state.setGameId(game.getGameId());
        state.setUserId(game.getUserId());
        state.setDifficulty(game.getDifficulty());
        state.setMistakes(game.getMistakes());
        state.setTimeElapsed(game.getTimeElapsed());
        state.setStartTime(game.getStartTime());
        state.setTimerRunning(game.isTimerRunning());
        state.setLastResumedAt(game.getLastResumedAt());
        state.setHintsUsed(game.getHintsUsed());
        state.setCompleted(game.getStatus() != GameStatus.IN_PROGRESS);
        state.setOutcome(resolveOutcome(game.getStatus()));
        state.setNewBestTime(false);

        state.setPuzzle(deserializeBoard(game.getPuzzleJson()));
        state.setCurrentBoard(deserializeBoard(game.getCurrentBoardJson()));
        state.setSolution(deserializeBoard(game.getSolutionJson()));
        state.setMoveHistory(deserializeMoveHistory(game.getMoveHistoryJson()));
        state.setNotes(deserializeNotes(game.getNotesJson()));
        state.setHint(deserializeHint(game.getHintJson()));

        return state;
    }

    public Game toEntity(GameState state) {
        Game game = new Game();
        game.setGameId(state.getGameId());
        game.setUserId(state.getUserId());
        game.setDifficulty(state.getDifficulty());
        game.setPuzzleJson(serializeBoard(state.getPuzzle()));
        game.setCurrentBoardJson(serializeBoard(state.getCurrentBoard()));
        game.setSolutionJson(serializeBoard(state.getSolution()));
        game.setMistakes(state.getMistakes());
        game.setTimeElapsed(state.getTimeElapsed());
        game.setStartTime(state.getStartTime());
        game.setTimerRunning(state.isTimerRunning());
        game.setLastResumedAt(state.getLastResumedAt());
        game.setHintsUsed(state.getHintsUsed());
        game.setMoveHistoryJson(serializeMoveHistory(state.getMoveHistory()));
        game.setNotesJson(serializeNotes(state.getNotes()));
        game.setHintJson(serializeHint(state.getHint()));
        String outcome = state.getOutcome();
        if ("WON".equals(outcome)) {
            game.setStatus(GameStatus.COMPLETED);
        } else if ("LOST".equals(outcome)) {
            game.setStatus(GameStatus.LOST);
        } else {
            game.setStatus(state.isCompleted() ? GameStatus.COMPLETED : GameStatus.IN_PROGRESS);
        }
        return game;
    }

    public void updateEntity(Game game, GameState state) {
        game.setCurrentBoardJson(serializeBoard(state.getCurrentBoard()));
        game.setMistakes(state.getMistakes());
        game.setTimeElapsed(state.getTimeElapsed());
        game.setTimerRunning(state.isTimerRunning());
        game.setLastResumedAt(state.getLastResumedAt());
        game.setHintsUsed(state.getHintsUsed());
        game.setMoveHistoryJson(serializeMoveHistory(state.getMoveHistory()));
        game.setNotesJson(serializeNotes(state.getNotes()));
        game.setHintJson(serializeHint(state.getHint()));

        String outcome = state.getOutcome();
        if ("WON".equals(outcome)) {
            game.setStatus(GameStatus.COMPLETED);
        } else if ("LOST".equals(outcome)) {
            game.setStatus(GameStatus.LOST);
        } else if (state.isCompleted()) {
            game.setStatus(state.getMistakes() >= GameConstants.MAX_MISTAKES
                    ? GameStatus.LOST
                    : GameStatus.COMPLETED);
        } else {
            game.setStatus(GameStatus.IN_PROGRESS);
        }

        if (state.isCompleted() || "WON".equals(outcome) || "LOST".equals(outcome)) {
            game.setCompletedAt(LocalDateTime.now());
        }
    }

    public String serializeNotesPublic(List<List<List<Integer>>> notes) {
        return serializeNotes(notes);
    }

    private String resolveOutcome(GameStatus status) {
        if (status == GameStatus.COMPLETED) return "WON";
        if (status == GameStatus.IN_PROGRESS) return "IN_PROGRESS";
        return "LOST";
    }

    public String serializeBoard(int[][] board) {
        try {
            return objectMapper.writeValueAsString(board);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Failed to serialize board", e);
        }
    }

    private int[][] deserializeBoard(String json) {
        try {
            return objectMapper.readValue(json, int[][].class);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Failed to deserialize board", e);
        }
    }

    private String serializeMoveHistory(List<MoveHistory> history) {
        try {
            return objectMapper.writeValueAsString(history != null ? history : new ArrayList<>());
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Failed to serialize move history", e);
        }
    }

    private List<MoveHistory> deserializeMoveHistory(String json) {
        if (json == null || json.isBlank())
            return new ArrayList<>();
        try {
            return objectMapper.readValue(json, new TypeReference<List<MoveHistory>>() {
            });
        } catch (JsonProcessingException e) {
            return new ArrayList<>();
        }
    }

    private String serializeNotes(List<List<List<Integer>>> notes) {
        try {
            return objectMapper.writeValueAsString(notes != null ? notes : emptyNotes());
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Failed to serialize notes", e);
        }
    }

    private List<List<List<Integer>>> deserializeNotes(String json) {
        if (json == null || json.isBlank())
            return emptyNotes();
        try {
            return objectMapper.readValue(json, new TypeReference<List<List<List<Integer>>>>() {
            });
        } catch (JsonProcessingException e) {
            return emptyNotes();
        }
    }

    private String serializeHint(Map<String, Object> hint) {
        if (hint == null || hint.isEmpty()) return null;
        try {
            return objectMapper.writeValueAsString(hint);
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Failed to serialize hint", e);
        }
    }

    private Map<String, Object> deserializeHint(String json) {
        if (json == null || json.isBlank()) return null;
        try {
            return objectMapper.readValue(json, new TypeReference<LinkedHashMap<String, Object>>() {
            });
        } catch (JsonProcessingException e) {
            return null;
        }
    }

    private List<List<List<Integer>>> emptyNotes() {
        List<List<List<Integer>>> notes = new ArrayList<>();
        for (int i = 0; i < GameConstants.GRID_SIZE; i++) {
            List<List<Integer>> row = new ArrayList<>();
            for (int j = 0; j < GameConstants.GRID_SIZE; j++)
                row.add(new ArrayList<>());
            notes.add(row);
        }
        
        return notes;
    }
}


