package com.sudoku.dto.response;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class AuthResponse {
    private Long userId;
    private String username;
    private String email;
    private String userType;
    private String anonymousToken;
    private String message;
    
    public AuthResponse(Long userId, String username, String email, String userType, String anonymousToken) {
        this.userId = userId;
        this.username = username;
        this.email = email;
        this.userType = userType;
        this.anonymousToken = anonymousToken;
    }
}