package com.sudoku.repository;

import com.sudoku.entity.Game;
import com.sudoku.enums.GameStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface GameRepository extends JpaRepository<Game, Long> {

    Optional<Game> findByGameId(String gameId);

    boolean existsByGameId(String gameId);

    void deleteByGameId(String gameId);

    List<Game> findByUserId(Long userId);

    List<Game> findByUserIdAndStatus(Long userId, GameStatus status);

    List<Game> findByUserIdOrderByCreatedAtDesc(Long userId);

    @Query("SELECT g FROM Game g WHERE g.userId = :userId AND g.status = 'IN_PROGRESS' ORDER BY g.createdAt DESC")
    List<Game> findActiveGamesByUserId(@Param("userId") Long userId);

    @Query("SELECT g FROM Game g WHERE g.userId = :userId AND g.status = 'COMPLETED' ORDER BY g.completedAt DESC")
    List<Game> findCompletedGamesByUserId(@Param("userId") Long userId);

    @Modifying
    @Query("UPDATE Game g SET g.status = :newStatus WHERE g.status = :oldStatus AND g.createdAt < :cutoffTime")
    int updateStatusForOldGames(@Param("oldStatus") GameStatus oldStatus, @Param("newStatus") GameStatus newStatus,
            @Param("cutoffTime") LocalDateTime cutoffTime);

    Long countByStatus(GameStatus status);

    Long countByDifficulty(String difficulty);
}