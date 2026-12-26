-- ==========================================
-- ArenaOS V3: Align schema with JPA entities
-- PostgreSQL / Supabase Compatible
-- ==========================================

-- 1. app_user: add missing profile columns + widen email
ALTER TABLE app_user
    ADD COLUMN IF NOT EXISTS theme_preference VARCHAR(10) DEFAULT 'DARK',
    ADD COLUMN IF NOT EXISTS account_status VARCHAR(20) DEFAULT 'ACTIVE',
    ADD COLUMN IF NOT EXISTS bio TEXT,
    ADD COLUMN IF NOT EXISTS country VARCHAR(80),
    ADD COLUMN IF NOT EXISTS notification_prefs JSON,
    ADD COLUMN IF NOT EXISTS privacy_prefs JSON,
    ADD COLUMN IF NOT EXISTS friend_request_policy VARCHAR(20) DEFAULT 'EVERYONE',
    ADD COLUMN IF NOT EXISTS friend_count INT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS tournaments_played INT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS tournaments_won INT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS matches_played INT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS matches_won INT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS total_points INT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS current_rank_tier VARCHAR(30),
    ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS password_reset_token VARCHAR(100),
    ADD COLUMN IF NOT EXISTS password_reset_token_expiry TIMESTAMP;

ALTER TABLE app_user ALTER COLUMN email TYPE VARCHAR(120);

-- 2. tournament: add game_id, rules, format; widen status; narrow prize/entry to INT
ALTER TABLE tournament
    ADD COLUMN IF NOT EXISTS game_id BIGINT,
    ADD COLUMN IF NOT EXISTS rules TEXT,
    ADD COLUMN IF NOT EXISTS format TEXT;

ALTER TABLE tournament
    ALTER COLUMN status TYPE VARCHAR(30),
    ALTER COLUMN prize_pool TYPE INT USING prize_pool::INT,
    ALTER COLUMN entry_fee TYPE INT USING entry_fee::INT;

ALTER TABLE tournament
    ADD CONSTRAINT fk_tournament_game FOREIGN KEY (game_id) REFERENCES game(id) ON DELETE SET NULL;

-- 3. leaderboard_entry: add tournaments_played, rename rank_tier -> current_rank_tier, narrow total_points to INT
ALTER TABLE leaderboard_entry
    ADD COLUMN IF NOT EXISTS tournaments_played INT DEFAULT 0;

ALTER TABLE leaderboard_entry
    RENAME COLUMN rank_tier TO current_rank_tier;

ALTER TABLE leaderboard_entry
    ALTER COLUMN total_points TYPE INT USING total_points::INT;

-- 4. game: widen name to 100? entity says 80, DB 100 is fine (longer). No change needed.