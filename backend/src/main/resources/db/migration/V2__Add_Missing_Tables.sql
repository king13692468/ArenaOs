-- ==========================================
-- ArenaOS V2: Add Missing Tables
-- PostgreSQL / Supabase Compatible
-- ==========================================

-- 1. Announcements table
CREATE TABLE IF NOT EXISTS announcements (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    content TEXT,
    created_by BIGINT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_announcement_created_by FOREIGN KEY (created_by) REFERENCES app_user(id)
);

-- 2. Friend Requests table
CREATE TABLE IF NOT EXISTS friend_requests (
    id BIGSERIAL PRIMARY KEY,
    sender_id BIGINT NOT NULL,
    receiver_id BIGINT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_friend_request UNIQUE (sender_id, receiver_id),
    CONSTRAINT fk_friend_request_sender FOREIGN KEY (sender_id) REFERENCES app_user(id) ON DELETE CASCADE,
    CONSTRAINT fk_friend_request_receiver FOREIGN KEY (receiver_id) REFERENCES app_user(id) ON DELETE CASCADE
);

-- 3. Friendships table
CREATE TABLE IF NOT EXISTS friendships (
    id BIGSERIAL PRIMARY KEY,
    user_id_low BIGINT NOT NULL,
    user_id_high BIGINT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_friendship UNIQUE (user_id_low, user_id_high),
    CONSTRAINT fk_friendship_low FOREIGN KEY (user_id_low) REFERENCES app_user(id) ON DELETE CASCADE,
    CONSTRAINT fk_friendship_high FOREIGN KEY (user_id_high) REFERENCES app_user(id) ON DELETE CASCADE
);

-- 4. Matches table
CREATE TABLE IF NOT EXISTS matches (
    id BIGSERIAL PRIMARY KEY,
    tournament_id BIGINT NOT NULL,
    round INT NOT NULL DEFAULT 1,
    match_number INT DEFAULT 1,
    player1_id BIGINT,
    player2_id BIGINT,
    scheduled_at TIMESTAMP,
    status VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED',
    score1 INT DEFAULT 0,
    score2 INT DEFAULT 0,
    winner_id BIGINT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_match_tournament FOREIGN KEY (tournament_id) REFERENCES tournament(id) ON DELETE CASCADE,
    CONSTRAINT fk_match_player1 FOREIGN KEY (player1_id) REFERENCES app_user(id) ON DELETE SET NULL,
    CONSTRAINT fk_match_player2 FOREIGN KEY (player2_id) REFERENCES app_user(id) ON DELETE SET NULL,
    CONSTRAINT fk_match_winner FOREIGN KEY (winner_id) REFERENCES app_user(id) ON DELETE SET NULL
);

-- 5. Notifications table
CREATE TABLE IF NOT EXISTS notifications (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL,
    type VARCHAR(30) NOT NULL,
    message TEXT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notification_user FOREIGN KEY (user_id) REFERENCES app_user(id) ON DELETE CASCADE
);

-- ==========================================
-- Indexes for the new tables
-- ==========================================
CREATE INDEX idx_announcement_created_by ON announcements(created_by);
CREATE INDEX idx_friend_request_sender ON friend_requests(sender_id);
CREATE INDEX idx_friend_request_receiver ON friend_requests(receiver_id);
CREATE INDEX idx_friendship_low ON friendships(user_id_low);
CREATE INDEX idx_friendship_high ON friendships(user_id_high);
CREATE INDEX idx_match_tournament ON matches(tournament_id);
CREATE INDEX idx_match_player1 ON matches(player1_id);
CREATE INDEX idx_match_player2 ON matches(player2_id);
CREATE INDEX idx_match_winner ON matches(winner_id);
CREATE INDEX idx_notification_user ON notifications(user_id);
CREATE INDEX idx_notification_read ON notifications(is_read);