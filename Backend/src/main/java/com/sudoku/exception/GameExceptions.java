package com.sudoku.exception;

public final class GameExceptions {
    private GameExceptions() {}

    public static class NotFound extends RuntimeException {
        private static final long serialVersionUID = 1L;

        public NotFound(String gameId) {
            super("Game not found: " + gameId);
        }
    }

    public static class Completed extends RuntimeException {
        private static final long serialVersionUID = 1L;

        public Completed() {
            super("Game is already completed");
        }

        public Completed(String message) {
            super(message);
        }
    }

    public static class NoMovesToUndo extends RuntimeException {
        private static final long serialVersionUID = 1L;

        public NoMovesToUndo() {
            super("No moves to undo");
        }
    }

    public static class HintNotAvailable extends RuntimeException {
        private static final long serialVersionUID = 1L;

        public HintNotAvailable() {
            super("No hint available");
        }

        public HintNotAvailable(String message) {
            super(message);
        }
    }

    public static class InvalidCredentials extends RuntimeException {
        private static final long serialVersionUID = 1L;

        public InvalidCredentials() {
            super("Invalid credentials");
        }
    }

    public static class UserNotFound extends RuntimeException {
        private static final long serialVersionUID = 1L;

        public UserNotFound() {
            super("User not found");
        }
    }

    public static class Conflict extends RuntimeException {
        private static final long serialVersionUID = 1L;

        public Conflict(String message) {
            super(message);
        }
    }
}
