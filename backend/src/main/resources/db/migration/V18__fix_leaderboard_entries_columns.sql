-- =========================================================
-- FIX LEADERBOARD ENTRIES TABLE
-- =========================================================

ALTER TABLE leaderboard_entries
    ADD COLUMN IF NOT EXISTS accepted_submissions INTEGER NOT NULL DEFAULT 0;

ALTER TABLE leaderboard_entries
    ADD COLUMN IF NOT EXISTS total_submissions INTEGER NOT NULL DEFAULT 0;

ALTER TABLE leaderboard_entries
    ADD COLUMN IF NOT EXISTS problems_solved INTEGER NOT NULL DEFAULT 0;

ALTER TABLE leaderboard_entries
    ADD COLUMN IF NOT EXISTS acceptance_rate DOUBLE PRECISION NOT NULL DEFAULT 0.0;

ALTER TABLE leaderboard_entries
    ADD COLUMN IF NOT EXISTS weighted_score DOUBLE PRECISION NOT NULL DEFAULT 0.0;

ALTER TABLE leaderboard_entries
    ADD COLUMN IF NOT EXISTS fastest_accepted_time BIGINT;

ALTER TABLE leaderboard_entries
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;