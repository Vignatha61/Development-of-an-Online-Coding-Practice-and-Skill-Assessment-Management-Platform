-- =========================================================
-- SET DEFAULT XP FOR NEW USERS
-- =========================================================

ALTER TABLE users
    ALTER COLUMN xp SET DEFAULT 200;


-- =========================================================
-- ENSURE EXISTING NULL XP VALUES ARE INITIALIZED
-- =========================================================

UPDATE users
SET xp = 200
WHERE xp IS NULL;