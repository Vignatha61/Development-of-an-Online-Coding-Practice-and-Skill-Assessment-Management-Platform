ALTER TABLE test_cases
ALTER COLUMN time_limit TYPE BIGINT
    USING time_limit::BIGINT;

ALTER TABLE test_cases
ALTER COLUMN memory_limit TYPE BIGINT
    USING memory_limit::BIGINT;