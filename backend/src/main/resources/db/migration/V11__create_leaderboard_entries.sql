CREATE TABLE leaderboard_entries
(
    id BIGSERIAL PRIMARY KEY,

    user_id BIGINT NOT NULL,

    problems_solved INTEGER NOT NULL DEFAULT 0,

    total_score INTEGER NOT NULL DEFAULT 0,

    acceptance_rate DOUBLE PRECISION NOT NULL DEFAULT 0,

    fastest_execution_time BIGINT NOT NULL DEFAULT 0,

    language VARCHAR(30),

    week VARCHAR(20),

    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_leaderboard_user
        FOREIGN KEY (user_id)
            REFERENCES users(id)
            ON DELETE CASCADE
);