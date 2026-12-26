-- ==========================================
-- ArenaOS V1 Initial Schema (Flyway Migration)
-- PostgreSQL / Supabase Compatible
-- ==========================================

-- 1. Games table
CREATE TABLE IF NOT EXISTS game (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(50),
    is_popular BOOLEAN DEFAULT FALSE,
    cover_image VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Users table (note: "user" is reserved in PostgreSQL, so we use app_user)
CREATE TABLE IF NOT EXISTS app_user (
    id BIGSERIAL PRIMARY KEY,
    player_id VARCHAR(20) NOT NULL UNIQUE,
    username VARCHAR(50) NOT NULL UNIQUE,
    display_name VARCHAR(100),
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'PLAYER',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Tournaments table
CREATE TABLE IF NOT EXISTS tournament (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    slug VARCHAR(200) NOT NULL UNIQUE,
    description TEXT,
    cover_image VARCHAR(255),
    platform VARCHAR(20) DEFAULT 'PC',
    mode VARCHAR(20) DEFAULT 'MULTIPLAYER',
    max_players INT DEFAULT 32,
    prize_pool BIGINT DEFAULT 0,
    entry_fee BIGINT DEFAULT 0,
    start_time TIMESTAMP,
    registration_close_time TIMESTAMP,
    status VARCHAR(20) DEFAULT 'DRAFT',
    created_by BIGINT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES app_user(id)
);

-- 4. Registrations table
CREATE TABLE IF NOT EXISTS registration (
    id BIGSERIAL PRIMARY KEY,
    tournament_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    status VARCHAR(20) DEFAULT 'REGISTERED',
    registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tournament_id, user_id),
    FOREIGN KEY (tournament_id) REFERENCES tournament(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES app_user(id) ON DELETE CASCADE
);

-- 5. Leaderboard entries table
CREATE TABLE IF NOT EXISTS leaderboard_entry (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    game_id BIGINT NOT NULL,
    total_points BIGINT DEFAULT 0,
    tournaments_won INT DEFAULT 0,
    rank_tier VARCHAR(20) DEFAULT 'IRON',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, game_id),
    FOREIGN KEY (user_id) REFERENCES app_user(id) ON DELETE CASCADE,
    FOREIGN KEY (game_id) REFERENCES game(id) ON DELETE CASCADE
);

-- ==========================================
-- Indexes for Performance
-- ==========================================

-- Tournament indexes
CREATE INDEX idx_tournament_status ON tournament(status);
CREATE INDEX idx_tournament_created ON tournament(created_at);
CREATE INDEX idx_tournament_slug ON tournament(slug);
CREATE INDEX idx_tournament_game ON tournament(id);

-- Registration indexes
CREATE INDEX idx_registration_tournament ON registration(tournament_id);
CREATE INDEX idx_registration_user ON registration(user_id);

-- Leaderboard indexes
CREATE INDEX idx_leaderboard_game ON leaderboard_entry(game_id);
CREATE INDEX idx_leaderboard_points ON leaderboard_entry(total_points DESC);
CREATE INDEX idx_leaderboard_tier ON leaderboard_entry(rank_tier);

-- User indexes
CREATE INDEX idx_user_email ON app_user(email);
CREATE INDEX idx_user_username ON app_user(username);

-- ==========================================
-- Insert Initial Data (Optional)
-- ==========================================

-- Insert default games (ArenaOS launch titles)
INSERT INTO game (name, category, is_popular, cover_image)
VALUES 
    ('Valorant', 'FPS', TRUE, NULL),
    ('Counter-Strike 2', 'FPS', TRUE, NULL),
    ('League of Legends', 'MOBA', TRUE, NULL),
    ('Rocket League', 'Racing', TRUE, NULL),
    ('Free Fire', 'FPS', FALSE, NULL);

-- Insert admin user (password: Admin@1234 encoded with BCrypt)
-- NOTE: In production, you'd encode this separately with: spring.security.passwordencoder
-- Here we use a BCrypt hash placeholder:
INSERT INTO app_user (player_id, username, display_name, email, password_hash, role)
VALUES 
    ('AOS-ADMIN', 'admin', 'System Administrator', 'admin@arenaos.local',
     '$2a$10$N9qo8uFSiGqmInfoKHdS1eX2Y3QvRKxYwFH0b8fH7I4eC.2u7.FqK', 'ADMIN');

-- Set sequence starts for ID consistency
SELECT setval('game_id_seq', 100);
SELECT setval('app_user_id_seq', 1000);
SELECT setval('tournament_id_seq', 500);
SELECT setval('registration_id_seq', 1000);
SELECT setval('leaderboard_entry_id_seq', 1000);