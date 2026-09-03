CREATE TABLE contest_submissions (

                                     id BIGSERIAL PRIMARY KEY,

                                     contest_id BIGINT NOT NULL,

                                     user_id BIGINT NOT NULL,

                                     participant_id BIGINT NOT NULL,

                                     problem_id BIGINT NOT NULL,

                                     source_code TEXT NOT NULL,

                                     language VARCHAR(30) NOT NULL,

                                     status VARCHAR(40) NOT NULL,

                                     execution_time BIGINT DEFAULT 0,

                                     memory_used BIGINT DEFAULT 0,

                                     total_test_cases INTEGER DEFAULT 0,

                                     passed_test_cases INTEGER DEFAULT 0,

                                     failed_test_cases INTEGER DEFAULT 0,

                                     points_awarded INTEGER DEFAULT 0,

                                     error_message TEXT,

                                     submitted_at TIMESTAMP NOT NULL,

                                     CONSTRAINT fk_contest_submission_contest
                                         FOREIGN KEY (contest_id)
                                             REFERENCES contests(id)
                                             ON DELETE CASCADE,

                                     CONSTRAINT fk_contest_submission_user
                                         FOREIGN KEY (user_id)
                                             REFERENCES users(id)
                                             ON DELETE CASCADE,

                                     CONSTRAINT fk_contest_submission_participant
                                         FOREIGN KEY (participant_id)
                                             REFERENCES contest_participants(id)
                                             ON DELETE CASCADE,

                                     CONSTRAINT fk_contest_submission_problem
                                         FOREIGN KEY (problem_id)
                                             REFERENCES problems(id)
                                             ON DELETE CASCADE
);


CREATE INDEX idx_contest_submission_contest
    ON contest_submissions(contest_id);


CREATE INDEX idx_contest_submission_user
    ON contest_submissions(user_id);


CREATE INDEX idx_contest_submission_problem
    ON contest_submissions(problem_id);


CREATE INDEX idx_contest_submission_participant
    ON contest_submissions(participant_id);


CREATE INDEX idx_contest_submission_contest_user
    ON contest_submissions(contest_id, user_id);


CREATE INDEX idx_contest_submission_contest_problem
    ON contest_submissions(contest_id, problem_id);