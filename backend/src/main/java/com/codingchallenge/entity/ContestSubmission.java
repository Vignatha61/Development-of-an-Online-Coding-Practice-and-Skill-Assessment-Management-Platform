package com.codingchallenge.entity;

import com.codingchallenge.enums.SubmissionStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "contest_submissions",
        indexes = {
                @Index(
                        name = "idx_contest_submission_contest",
                        columnList = "contest_id"
                ),
                @Index(
                        name = "idx_contest_submission_user",
                        columnList = "user_id"
                ),
                @Index(
                        name = "idx_contest_submission_problem",
                        columnList = "problem_id"
                ),
                @Index(
                        name = "idx_contest_submission_participant",
                        columnList = "participant_id"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ContestSubmission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // =========================================================
    // CONTEST
    // =========================================================

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "contest_id",
            nullable = false
    )
    private Contest contest;

    // =========================================================
    // USER
    // =========================================================

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "user_id",
            nullable = false
    )
    private User user;

    // =========================================================
    // PARTICIPANT
    // =========================================================

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "participant_id",
            nullable = false
    )
    private ContestParticipant participant;

    // =========================================================
    // PROBLEM
    // =========================================================

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "problem_id",
            nullable = false
    )
    private Problem problem;

    // =========================================================
    // SOURCE CODE
    // =========================================================

    @Lob
    @Column(
            name = "source_code",
            nullable = false,
            columnDefinition = "TEXT"
    )
    private String sourceCode;

    // =========================================================
    // LANGUAGE
    // =========================================================

    @Column(
            name = "language",
            nullable = false,
            length = 30
    )
    private String language;

    // =========================================================
    // STATUS
    // =========================================================

    @Enumerated(EnumType.STRING)
    @Column(
            name = "status",
            nullable = false,
            length = 40
    )
    private SubmissionStatus status;

    // =========================================================
    // EXECUTION
    // =========================================================

    @Column(name = "execution_time")
    private Long executionTime;

    @Column(name = "memory_used")
    private Long memoryUsed;

    @Column(name = "total_test_cases")
    private Integer totalTestCases;

    @Column(name = "passed_test_cases")
    private Integer passedTestCases;

    @Column(name = "failed_test_cases")
    private Integer failedTestCases;

    // =========================================================
    // POINTS
    // =========================================================

    @Column(name = "points_awarded")
    private Integer pointsAwarded;

    // =========================================================
    // ERROR
    // =========================================================

    @Lob
    @Column(
            name = "error_message",
            columnDefinition = "TEXT"
    )
    private String errorMessage;

    // =========================================================
    // SUBMITTED TIME
    // =========================================================

    @Column(
            name = "submitted_at",
            nullable = false
    )
    private LocalDateTime submittedAt;
}