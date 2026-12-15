package com.sudoku.repository;

import com.sudoku.entity.Game;
import com.sudoku.enums.GameStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.Optional;

public interface GameRepository extends JpaRepository<Game, Long> {

    Optional<Game> findByGameId(String gameId);

    boolean existsByGameId(String gameId);

    void deleteByGameId(String gameId);

    @Modifying
    @Query("UPDATE Game g SET g.status = :newStatus WHERE g.status = :oldStatus AND g.createdAt < :cutoffTime")
    int updateStatusForOldGames(@Param("oldStatus") GameStatus oldStatus, @Param("newStatus") GameStatus newStatus,
            @Param("cutoffTime") LocalDateTime cutoffTime);

    @Modifying
    @Query("UPDATE Game g SET g.notesJson = :notesJson WHERE g.gameId = :gameId")
    int updateNotesByGameId(@Param("gameId") String gameId, @Param("notesJson") String notesJson);

}