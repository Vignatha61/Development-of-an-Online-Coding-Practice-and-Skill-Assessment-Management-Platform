package com.codingchallenge.entity;

import com.codingchallenge.enums.SubmissionStatus;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "submissions",
        indexes = {
                @Index(
                        name = "idx_submissions_user_id",
                        columnList = "user_id"
                ),
                @Index(
                        name = "idx_submissions_problem_id",
                        columnList = "problem_id"
                ),
                @Index(
                        name = "idx_submissions_submitted_at",
                        columnList = "submitted_at"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({
        "hibernateLazyInitializer",
        "handler"
})
public class Submission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // =========================================================
    // SOURCE CODE
    // =========================================================

    @Column(
            columnDefinition = "TEXT",
            nullable = false
    )
    private String sourceCode;

    // =========================================================
    // LANGUAGE
    // =========================================================

    @Column(nullable = false)
    private String language;

    // =========================================================
    // STATUS
    // =========================================================

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SubmissionStatus status;

    // =========================================================
    // EXECUTION INFORMATION
    // =========================================================

    private Long executionTime;

    private Long memoryUsed;

    private Integer totalTestCases;

    private Integer passedTestCases;

    private Integer failedTestCases;

    // =========================================================
    // ERROR
    // =========================================================

    @Column(columnDefinition = "TEXT")
    private String errorMessage;

    // =========================================================
    // SUBMITTED TIME
    // =========================================================

    @Column(nullable = false)
    private LocalDateTime submittedAt;

    // =========================================================
    // OWNER
    // =========================================================

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "user_id",
            nullable = false
    )
    private User user;

    // =========================================================
    // PROBLEM
    // =========================================================

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "problem_id",
            nullable = false
    )
    private Problem problem;
}