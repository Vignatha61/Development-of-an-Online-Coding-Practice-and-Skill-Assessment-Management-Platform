-- =========================================================
-- V19 - COMPLETE LEADERBOARD SCHEMA
-- =========================================================

-- ---------------------------------------------------------
-- 1. Add period_type required by LeaderboardEntry entity
-- ---------------------------------------------------------

ALTER TABLE leaderboard_entries
    ADD COLUMN IF NOT EXISTS period_type VARCHAR(20);

-- ---------------------------------------------------------
-- 2. Add weighted_score required by LeaderboardEntry entity
-- ---------------------------------------------------------

ALTER TABLE leaderboard_entries
    ADD COLUMN IF NOT EXISTS weighted_score DOUBLE PRECISION;

-- ---------------------------------------------------------
-- 3. Add fastest_accepted_time required by LeaderboardEntry
-- ---------------------------------------------------------

ALTER TABLE leaderboard_entries
    ADD COLUMN IF NOT EXISTS fastest_accepted_time BIGINT;

-- ---------------------------------------------------------
-- 4. Make sure total_submissions exists
-- ---------------------------------------------------------

ALTER TABLE leaderboard_entries
    ADD COLUMN IF NOT EXISTS total_submissions INTEGER;

-- ---------------------------------------------------------
-- 5. Make sure accepted_submissions exists
-- ---------------------------------------------------------

ALTER TABLE leaderboard_entries
    ADD COLUMN IF NOT EXISTS accepted_submissions INTEGER;

-- ---------------------------------------------------------
-- 6. Make sure acceptance_rate exists
-- ---------------------------------------------------------

ALTER TABLE leaderboard_entries
    ADD COLUMN IF NOT EXISTS acceptance_rate DOUBLE PRECISION;

-- ---------------------------------------------------------
-- 7. Make sure problems_solved exists
-- ---------------------------------------------------------

ALTER TABLE leaderboard_entries
    ADD COLUMN IF NOT EXISTS problems_solved INTEGER;

-- ---------------------------------------------------------
-- 8. Initialize NULL values
-- ---------------------------------------------------------

UPDATE leaderboard_entries
SET problems_solved = 0
WHERE problems_solved IS NULL;

UPDATE leaderboard_entries
SET total_submissions = 0
WHERE total_submissions IS NULL;

UPDATE leaderboard_entries
SET accepted_submissions = 0
WHERE accepted_submissions IS NULL;

UPDATE leaderboard_entries
SET acceptance_rate = 0.0
WHERE acceptance_rate IS NULL;

-- ---------------------------------------------------------
-- 9. Migrate old total_score into weighted_score
-- ---------------------------------------------------------

UPDATE leaderboard_entries
SET weighted_score =
        COALESCE(total_score, 0)
WHERE weighted_score IS NULL;

-- ---------------------------------------------------------
-- 10. Migrate old fastest_execution_time
--     into fastest_accepted_time
-- ---------------------------------------------------------

UPDATE leaderboard_entries
SET fastest_accepted_time =
        CASE
            WHEN fastest_execution_time IS NULL
                OR fastest_execution_time = 0
                THEN NULL
            ELSE fastest_execution_time
            END
WHERE fastest_accepted_time IS NULL;

-- ---------------------------------------------------------
-- 11. Existing V11 records did not have period_type.
--
-- Treat existing leaderboard records as GLOBAL.
-- ---------------------------------------------------------

UPDATE leaderboard_entries
SET period_type = 'GLOBAL'
WHERE period_type IS NULL
   OR TRIM(period_type) = '';

-- ---------------------------------------------------------
-- 12. Existing V11 records may have NULL language.
--
-- Treat them as ALL.
-- ---------------------------------------------------------

UPDATE leaderboard_entries
SET language = 'ALL'
WHERE language IS NULL
   OR TRIM(language) = '';

-- ---------------------------------------------------------
-- 13. Make required columns NOT NULL
-- ---------------------------------------------------------

ALTER TABLE leaderboard_entries
    ALTER COLUMN period_type SET NOT NULL;

ALTER TABLE leaderboard_entries
    ALTER COLUMN language SET NOT NULL;

ALTER TABLE leaderboard_entries
    ALTER COLUMN problems_solved SET DEFAULT 0;

ALTER TABLE leaderboard_entries
    ALTER COLUMN problems_solved SET NOT NULL;

ALTER TABLE leaderboard_entries
    ALTER COLUMN total_submissions SET DEFAULT 0;

ALTER TABLE leaderboard_entries
    ALTER COLUMN total_submissions SET NOT NULL;

ALTER TABLE leaderboard_entries
    ALTER COLUMN accepted_submissions SET DEFAULT 0;

ALTER TABLE leaderboard_entries
    ALTER COLUMN accepted_submissions SET NOT NULL;

ALTER TABLE leaderboard_entries
    ALTER COLUMN acceptance_rate SET DEFAULT 0.0;

ALTER TABLE leaderboard_entries
    ALTER COLUMN acceptance_rate SET NOT NULL;

ALTER TABLE leaderboard_entries
    ALTER COLUMN weighted_score SET DEFAULT 0.0;

ALTER TABLE leaderboard_entries
    ALTER COLUMN weighted_score SET NOT NULL;

-- ---------------------------------------------------------
-- 14. updated_at
-- ---------------------------------------------------------

UPDATE leaderboard_entries
SET updated_at = CURRENT_TIMESTAMP
WHERE updated_at IS NULL;

ALTER TABLE leaderboard_entries
    ALTER COLUMN updated_at SET DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE leaderboard_entries
    ALTER COLUMN updated_at SET NOT NULL;

-- ---------------------------------------------------------
-- 15. Add the unique constraint expected by the entity
-- ---------------------------------------------------------

DO $$
BEGIN

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname =
              'uk_leaderboard_user_period_language'
    ) THEN

ALTER TABLE leaderboard_entries
    ADD CONSTRAINT
        uk_leaderboard_user_period_language
        UNIQUE (
                user_id,
                period_type,
                language
            );

END IF;

END $$;