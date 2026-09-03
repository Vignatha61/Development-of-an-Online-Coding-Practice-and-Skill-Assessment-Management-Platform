-- =========================================================
-- ADD XP TO USERS
-- =========================================================

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS xp INTEGER NOT NULL DEFAULT 100;


-- =========================================================
-- PROBLEM UNLOCKS
-- =========================================================

CREATE TABLE IF NOT EXISTS problem_unlocks (

                                               id BIGSERIAL PRIMARY KEY,

                                               user_id BIGINT NOT NULL,

                                               problem_id BIGINT NOT NULL,

                                               content_type VARCHAR(20) NOT NULL,

    content_index INTEGER NOT NULL,

    unlocked_at TIMESTAMP NOT NULL,

    CONSTRAINT fk_problem_unlock_user
    FOREIGN KEY (user_id)
    REFERENCES users(id)
    ON DELETE CASCADE,

    CONSTRAINT fk_problem_unlock_problem
    FOREIGN KEY (problem_id)
    REFERENCES problems(id)
    ON DELETE CASCADE,

    CONSTRAINT uk_user_problem_content
    UNIQUE (
               user_id,
               problem_id,
               content_type,
               content_index
           )
    );


-- =========================================================
-- INDEXES
-- =========================================================

CREATE INDEX IF NOT EXISTS idx_problem_unlock_user
    ON problem_unlocks(user_id);

CREATE INDEX IF NOT EXISTS idx_problem_unlock_problem
    ON problem_unlocks(problem_id);