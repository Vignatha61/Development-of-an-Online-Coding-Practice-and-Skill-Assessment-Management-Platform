ALTER TABLE problems
    ADD COLUMN hints TEXT;

ALTER TABLE problems
    ADD COLUMN editorial TEXT;

ALTER TABLE problems
    ADD COLUMN editorial_unlock_attempts INTEGER NOT NULL DEFAULT 3;