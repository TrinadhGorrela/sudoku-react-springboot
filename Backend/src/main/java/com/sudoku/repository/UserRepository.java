package com.sudoku.repository;

import com.sudoku.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    List<User> findAllByUsername(String username);

    boolean existsByEmail(String email);
}