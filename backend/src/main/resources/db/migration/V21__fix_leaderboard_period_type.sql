-- =========================================================
-- ADD LEADERBOARD PERIOD TYPE AND LANGUAGE FIXES
-- =========================================================

ALTER TABLE leaderboard_entries
    ADD COLUMN IF NOT EXISTS period_type VARCHAR(20);

UPDATE leaderboard_entries
SET period_type = 'GLOBAL'
WHERE period_type IS NULL;

ALTER TABLE leaderboard_entries
    ALTER COLUMN period_type SET NOT NULL;


ALTER TABLE leaderboard_entries
    ADD COLUMN IF NOT EXISTS language VARCHAR(30);

UPDATE leaderboard_entries
SET language = 'ALL'
WHERE language IS NULL;

ALTER TABLE leaderboard_entries
    ALTER COLUMN language SET NOT NULL;