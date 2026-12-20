CREATE INDEX IF NOT EXISTS idx_games_user_id ON games (user_id);
CREATE INDEX IF NOT EXISTS idx_games_status_created_at ON games (status, created_at);
CREATE INDEX IF NOT EXISTS idx_users_username ON users (username);
