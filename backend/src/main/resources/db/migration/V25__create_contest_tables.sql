-- =========================================================
-- V25 - CREATE CONTEST SYSTEM
-- =========================================================


-- =========================================================
-- 1. CONTESTS
-- =========================================================

CREATE TABLE contests
(
    id BIGSERIAL PRIMARY KEY,

    title VARCHAR(150) NOT NULL,

    description TEXT,

    start_time TIMESTAMP NOT NULL,

    end_time TIMESTAMP NOT NULL,

    created_by BIGINT NOT NULL,

    created_at TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_contest_created_by
        FOREIGN KEY (created_by)
            REFERENCES users(id)
            ON DELETE RESTRICT,

    CONSTRAINT chk_contest_time
        CHECK (end_time > start_time)
);


-- =========================================================
-- 2. CONTEST PROBLEMS
-- =========================================================

CREATE TABLE contest_problems
(
    id BIGSERIAL PRIMARY KEY,

    contest_id BIGINT NOT NULL,

    problem_id BIGINT NOT NULL,

    order_index INTEGER NOT NULL,

    points INTEGER NOT NULL DEFAULT 100,

    CONSTRAINT fk_contest_problem_contest
        FOREIGN KEY (contest_id)
            REFERENCES contests(id)
            ON DELETE CASCADE,

    CONSTRAINT fk_contest_problem_problem
        FOREIGN KEY (problem_id)
            REFERENCES problems(id)
            ON DELETE RESTRICT,

    CONSTRAINT uk_contest_problem
        UNIQUE (
                contest_id,
                problem_id
            ),

    CONSTRAINT uk_contest_order
        UNIQUE (
                contest_id,
                order_index
            ),

    CONSTRAINT chk_contest_problem_points
        CHECK (points > 0),

    CONSTRAINT chk_contest_problem_order
        CHECK (order_index > 0)
);


-- =========================================================
-- 3. CONTEST PARTICIPANTS
-- =========================================================

CREATE TABLE contest_participants
(
    id BIGSERIAL PRIMARY KEY,

    contest_id BIGINT NOT NULL,

    user_id BIGINT NOT NULL,

    score INTEGER NOT NULL DEFAULT 0,

    rank INTEGER,

    joined_at TIMESTAMP NOT NULL
                           DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_contest_participant_contest
        FOREIGN KEY (contest_id)
            REFERENCES contests(id)
            ON DELETE CASCADE,

    CONSTRAINT fk_contest_participant_user
        FOREIGN KEY (user_id)
            REFERENCES users(id)
            ON DELETE CASCADE,

    CONSTRAINT uk_contest_participant
        UNIQUE (
                contest_id,
                user_id
            ),

    CONSTRAINT chk_contest_participant_score
        CHECK (score >= 0),

    CONSTRAINT chk_contest_participant_rank
        CHECK (
            rank IS NULL OR rank > 0
            )
);


-- =========================================================
-- 4. INDEXES
-- =========================================================

CREATE INDEX idx_contests_start_time
    ON contests(start_time);


CREATE INDEX idx_contests_end_time
    ON contests(end_time);


CREATE INDEX idx_contest_problems_contest_id
    ON contest_problems(contest_id);


CREATE INDEX idx_contest_participants_contest_id
    ON contest_participants(contest_id);


CREATE INDEX idx_contest_participants_user_id
    ON contest_participants(user_id);