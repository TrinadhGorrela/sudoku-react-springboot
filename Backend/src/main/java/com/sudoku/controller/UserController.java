package com.sudoku.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import com.sudoku.dto.request.LoginRequest;
import com.sudoku.dto.request.RegisterRequest;
import com.sudoku.dto.response.AuthResponse;
import com.sudoku.dto.UserStatsDTO;
import com.sudoku.entity.User;
import com.sudoku.service.UserService;

@RestController
@RequestMapping("/api/user")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@Validated @RequestBody RegisterRequest request) {
        User user = userService.registerNewUser(
                request.getUsername(),
                request.getEmail(),
                request.getPassword());
        AuthResponse response = new AuthResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                "REGISTERED",
                null);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Validated @RequestBody LoginRequest request) {
        User user = userService.login(request.getUsernameOrEmail(), request.getPassword());
        AuthResponse response = new AuthResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                "REGISTERED",
                null);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{userId}/stats")
    public ResponseEntity<?> getUserStats(@PathVariable Long userId) {
        User user = userService.getUserById(userId);
        UserStatsDTO stats = new UserStatsDTO();
        stats.setUserId(user.getId());
        stats.setUsername(user.getUsername());
        stats.setTotalGamesPlayed(user.getTotalGamesPlayed());
        stats.setGamesWon(user.getGamesWon());
        stats.setBestTimeEasy(user.getBestTimeEasy());
        stats.setBestTimeMedium(user.getBestTimeMedium());
        stats.setBestTimeHard(user.getBestTimeHard());
        stats.setBestTimeExpert(user.getBestTimeExpert());
        stats.setBestTimeMaster(user.getBestTimeMaster());
        stats.setBestTimeExtreme(user.getBestTimeExtreme());
        return ResponseEntity.ok(stats);
    }
}
