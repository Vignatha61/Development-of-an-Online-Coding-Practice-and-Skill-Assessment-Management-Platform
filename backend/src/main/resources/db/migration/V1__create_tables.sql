-- ============================================
-- USERS
-- ============================================

CREATE TABLE users
(
    id BIGSERIAL PRIMARY KEY,

    full_name VARCHAR(255) NOT NULL,

    username VARCHAR(255) NOT NULL UNIQUE,

    email VARCHAR(255) NOT NULL UNIQUE,

    password VARCHAR(255) NOT NULL,

    role VARCHAR(20) NOT NULL,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- PROBLEMS
-- ============================================

CREATE TABLE problems
(
    id BIGSERIAL PRIMARY KEY,

    title VARCHAR(255) NOT NULL,

    description TEXT NOT NULL,

    difficulty VARCHAR(20) NOT NULL,

    input_format TEXT,

    output_format TEXT,

    constraints TEXT,

    sample_input TEXT,

    sample_output TEXT,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- TEST CASES
-- ============================================

CREATE TABLE test_cases
(
    id BIGSERIAL PRIMARY KEY,

    input TEXT NOT NULL,

    expected_output TEXT NOT NULL,

    hidden BOOLEAN NOT NULL DEFAULT FALSE,

    problem_id BIGINT NOT NULL,

    CONSTRAINT fk_testcase_problem
        FOREIGN KEY (problem_id)
            REFERENCES problems(id)
            ON DELETE CASCADE
);

-- ============================================
-- SUBMISSIONS
-- ============================================

CREATE TABLE submissions
(
    id BIGSERIAL PRIMARY KEY,

    source_code TEXT NOT NULL,

    language VARCHAR(100) NOT NULL,

    status VARCHAR(50) NOT NULL,

    execution_time BIGINT,

    memory_used BIGINT,

    submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    user_id BIGINT NOT NULL,

    problem_id BIGINT NOT NULL,

    CONSTRAINT fk_submission_user
        FOREIGN KEY (user_id)
            REFERENCES users(id)
            ON DELETE CASCADE,

    CONSTRAINT fk_submission_problem
        FOREIGN KEY (problem_id)
            REFERENCES problems(id)
            ON DELETE CASCADE
);