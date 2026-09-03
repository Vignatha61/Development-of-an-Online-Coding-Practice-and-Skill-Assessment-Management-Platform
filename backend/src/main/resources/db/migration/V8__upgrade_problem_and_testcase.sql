-- ===========================================
-- Upgrade Problems Table
-- ===========================================

ALTER TABLE problems
    ADD COLUMN java_starter_code TEXT;

ALTER TABLE problems
    ADD COLUMN python_starter_code TEXT;

ALTER TABLE problems
    ADD COLUMN cpp_starter_code TEXT;

ALTER TABLE problems
    ADD COLUMN javascript_starter_code TEXT;

ALTER TABLE problems
    ADD COLUMN tags VARCHAR(255);

-- ===========================================
-- Upgrade Test Cases Table
-- ===========================================

ALTER TABLE test_cases
    ADD COLUMN is_hidden BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE test_cases
    ADD COLUMN explanation TEXT;

ALTER TABLE test_cases
    ADD COLUMN order_index INTEGER NOT NULL DEFAULT 1;

ALTER TABLE test_cases
    ADD COLUMN time_limit INTEGER NOT NULL DEFAULT 5000;

ALTER TABLE test_cases
    ADD COLUMN memory_limit INTEGER NOT NULL DEFAULT 512;