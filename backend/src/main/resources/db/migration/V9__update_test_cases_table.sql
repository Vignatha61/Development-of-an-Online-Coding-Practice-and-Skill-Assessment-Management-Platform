-- ===========================================
-- Update Test Cases Table
-- ===========================================

ALTER TABLE test_cases
    ADD COLUMN input_description TEXT;

ALTER TABLE test_cases
    ADD COLUMN output_description TEXT;