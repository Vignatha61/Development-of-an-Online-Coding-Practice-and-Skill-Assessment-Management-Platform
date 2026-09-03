-- =========================================================
-- ADD CREATED_AT TO TEST CASES
-- =========================================================

ALTER TABLE test_cases
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;