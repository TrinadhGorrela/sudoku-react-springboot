package com.sudoku.entity;

import com.sudoku.enums.Difficulty;
import com.sudoku.enums.UserType;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20, columnDefinition = "VARCHAR(20)")
    private UserType userType = UserType.ANONYMOUS;

    private String username;

    @Column(unique = true)
    private String email;

    private String passwordHash;

    @Column(nullable = false)
    private Integer totalGamesPlayed = 0;

    @Column(nullable = false)
    private Integer gamesWon = 0;

    private Long bestTimeEasy;
    private Long bestTimeMedium;
    private Long bestTimeHard;
    private Long bestTimeExpert;
    private Long bestTimeMaster;
    private Long bestTimeExtreme;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime registeredAt;

    @Column(nullable = false)
    private LocalDateTime lastActive = LocalDateTime.now();

    public boolean updateBestTime(Difficulty difficulty, long completionTime) {
        switch (difficulty) {
            case EASY:
                if (bestTimeEasy == null || completionTime < bestTimeEasy) {
                    bestTimeEasy = completionTime;
                    return true;
                }
                return false;
            case MEDIUM:
                if (bestTimeMedium == null || completionTime < bestTimeMedium) {
                    bestTimeMedium = completionTime;
                    return true;
                }
                return false;
            case HARD:
                if (bestTimeHard == null || completionTime < bestTimeHard) {
                    bestTimeHard = completionTime;
                    return true;
                }
                return false;
            case EXPERT:
                if (bestTimeExpert == null || completionTime < bestTimeExpert) {
                    bestTimeExpert = completionTime;
                    return true;
                }
                return false;
            case MASTER:
                if (bestTimeMaster == null || completionTime < bestTimeMaster) {
                    bestTimeMaster = completionTime;
                    return true;
                }
                return false;
            case EXTREME:
                if (bestTimeExtreme == null || completionTime < bestTimeExtreme) {
                    bestTimeExtreme = completionTime;
                    return true;
                }
                return false;
            default:
                return false;
        }
    }

    public String getDisplayName() {
        if (userType == UserType.REGISTERED && username != null) {
            return username;
        }
        
        return "Player #" + id;
    }
}