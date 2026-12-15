package com.sudoku.service;

import com.sudoku.entity.User;
import com.sudoku.enums.Difficulty;
import com.sudoku.enums.UserType;
import com.sudoku.exception.GameExceptions;
import com.sudoku.repository.UserRepository;
import org.mindrot.jbcrypt.BCrypt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@Service
public class UserService {

    private static final Pattern GMAIL_PATTERN = Pattern.compile("^[a-z0-9._%+-]+@gmail\\.com$");

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional
    public User registerNewUser(String username, String email, String password) {
        String cleanUsername = username != null ? username.trim() : "";
        String cleanEmail = email != null ? email.trim().toLowerCase(Locale.ROOT) : "";
        if (!GMAIL_PATTERN.matcher(cleanEmail).matches()) {
            throw new IllegalArgumentException("Email must be a valid @gmail.com address");
        }
        if (userRepository.existsByEmail(cleanEmail)) {
            throw new GameExceptions.Conflict("Gmail already registered. Please log in instead.");
        }
        User user = new User();
        user.setUserType(UserType.REGISTERED);
        user.setUsername(cleanUsername);
        user.setEmail(cleanEmail);
        user.setPasswordHash(BCrypt.hashpw(password, BCrypt.gensalt()));
        user.setRegisteredAt(LocalDateTime.now());
        user.setCreatedAt(LocalDateTime.now());
        user.setLastActive(LocalDateTime.now());
        return userRepository.save(user);
    }

    public User login(String usernameOrEmail, String password) {
        String identifier = usernameOrEmail != null ? usernameOrEmail.trim() : "";
        User user;
        if (identifier.contains("@")) {
            user = userRepository.findByEmail(identifier.toLowerCase(Locale.ROOT))
                    .orElseThrow(GameExceptions.InvalidCredentials::new);
        } else {
            List<User> matches = userRepository.findAllByUsername(identifier);
            if (matches.isEmpty()) {
                throw new GameExceptions.InvalidCredentials();
            }
            if (matches.size() > 1) {
                throw new GameExceptions.Conflict("Multiple accounts use this username. Please sign in with your @gmail.com address.");
            }
            user = matches.get(0);
        }
        if (user.getUserType() != UserType.REGISTERED
                || user.getPasswordHash() == null
                || user.getPasswordHash().isBlank()
                || !BCrypt.checkpw(password, user.getPasswordHash())) {
            throw new GameExceptions.InvalidCredentials();
        }
        user.setLastActive(LocalDateTime.now());
        userRepository.save(user);
        return user;
    }

    public User getUserById(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(GameExceptions.UserNotFound::new);
    }

    @Transactional
    public boolean recordWin(Long userId, String difficulty, long completionTime) {
        User user = getUserById(userId);
        user.setGamesWon(user.getGamesWon() + 1);
        boolean newBestTime = user.updateBestTime(Difficulty.fromString(difficulty), completionTime);
        userRepository.save(user);
        return newBestTime;
    }

    @Transactional
    public void incrementGamesPlayed(Long userId) {
        User user = getUserById(userId);
        user.setTotalGamesPlayed(user.getTotalGamesPlayed() + 1);
        userRepository.save(user);
    }
}
