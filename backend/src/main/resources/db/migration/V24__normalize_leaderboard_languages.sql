-- =========================================================
-- V24 - NORMALIZE LEADERBOARD LANGUAGE VALUES
-- =========================================================

-- ---------------------------------------------------------
-- Normalize language values
-- ---------------------------------------------------------

UPDATE leaderboard_entries
SET language = LOWER(TRIM(language))
WHERE language IS NOT NULL;


-- ---------------------------------------------------------
-- Normalize period values
-- ---------------------------------------------------------

UPDATE leaderboard_entries
SET period_type = UPPER(TRIM(period_type))
WHERE period_type IS NOT NULL;


-- ---------------------------------------------------------
-- Convert empty language values to ALL
-- ---------------------------------------------------------

UPDATE leaderboard_entries
SET language = 'all'
WHERE language IS NULL
   OR TRIM(language) = '';


-- ---------------------------------------------------------
-- Convert empty period values to GLOBAL
-- ---------------------------------------------------------

UPDATE leaderboard_entries
SET period_type = 'GLOBAL'
WHERE period_type IS NULL
   OR TRIM(period_type) = '';