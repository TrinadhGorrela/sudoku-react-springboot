package com.sudoku.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import com.sudoku.dto.response.GameResponse;
import com.sudoku.model.GameState;
import com.sudoku.dto.response.HintResponse;
import com.sudoku.dto.request.MoveRequest;
import com.sudoku.dto.request.NotesUpdateRequest;
import com.sudoku.dto.response.ValidationResponse;
import com.sudoku.enums.Difficulty;
import com.sudoku.exception.GameExceptions;
import com.sudoku.service.GameService;
import com.sudoku.util.BoardValidator;
import com.sudoku.util.SmartHintGenerator;

@RestController
@RequestMapping("/api/game")
public class GameController {

    private final GameService gameService;

    public GameController(GameService gameService) {
        this.gameService = gameService;
    }

    @GetMapping("/difficulties")
    public ResponseEntity<?> getDifficulties() {
        return ResponseEntity.ok(Difficulty.options());
    }

    @PostMapping("/start")
    public ResponseEntity<?> startGame(
            @RequestParam(defaultValue = "MEDIUM") String difficulty,
            @RequestParam(required = false) Long userId) {
        Difficulty difficultyEnum = Difficulty.fromString(difficulty);
        GameState gameState = gameService.createGame(difficultyEnum.getValue(), userId);
        return ResponseEntity.ok(new GameResponse(gameState));
    }

    @GetMapping("/{gameId}")
    public ResponseEntity<?> getGame(@PathVariable String gameId) {
        return ResponseEntity.ok(new GameResponse(gameService.getGameState(gameId)));
    }

    @PostMapping("/{gameId}/move")
    public ResponseEntity<?> makeMove(
            @PathVariable String gameId,
            @Validated @RequestBody MoveRequest moveRequest) {
        int row = moveRequest.getRow();
        int col = moveRequest.getCol();
        int value = moveRequest.getValue();
        GameState updatedGame = gameService.makeMove(gameId, row, col, value);
        GameResponse response = new GameResponse(updatedGame);
        response.setCorrect(
                value == 0
                        || (BoardValidator.isValid(updatedGame.getCurrentBoard(), row, col, value)
                                && updatedGame.getSolution()[row][col] == value));
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{gameId}/undo")
    public ResponseEntity<?> undoMove(@PathVariable String gameId) {
        return ResponseEntity.ok(new GameResponse(gameService.undoMove(gameId)));
    }

    @PostMapping("/{gameId}/notes")
    public ResponseEntity<?> updateNotes(
            @PathVariable String gameId,
            @Validated @RequestBody NotesUpdateRequest request) {
        return ResponseEntity.ok(new GameResponse(gameService.saveNotes(gameId, request.getNotes())));
    }

    @PostMapping("/{gameId}/timer/pause")
    public ResponseEntity<?> pauseTimer(@PathVariable String gameId) {
        return ResponseEntity.ok(new GameResponse(gameService.pauseTimer(gameId)));
    }

    @PostMapping("/{gameId}/timer/resume")
    public ResponseEntity<?> resumeTimer(@PathVariable String gameId) {
        return ResponseEntity.ok(new GameResponse(gameService.resumeTimer(gameId)));
    }

    @GetMapping("/{gameId}/hint")
    public ResponseEntity<?> getHint(@PathVariable String gameId) {
        SmartHintGenerator.HintInfo hintInfo = gameService.getHint(gameId);
        return ResponseEntity.ok(new HintResponse(hintInfo));
    }

    @DeleteMapping("/{gameId}/hint")
    public ResponseEntity<?> clearHint(@PathVariable String gameId) {
        return ResponseEntity.ok(new GameResponse(gameService.clearHint(gameId)));
    }

    @DeleteMapping("/{gameId}")
    public ResponseEntity<?> deleteGame(@PathVariable String gameId) {
        if (!gameService.gameExists(gameId)) {
            throw new GameExceptions.NotFound(gameId);
        }
        gameService.deleteGame(gameId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{gameId}/validate")
    public ResponseEntity<?> validateSolution(@PathVariable String gameId) {
        boolean isValid = gameService.validateSolution(gameId);
        return ResponseEntity.ok(new ValidationResponse(
                isValid,
                isValid ? "Puzzle solved correctly!" : "Puzzle contains errors"));
    }
}
