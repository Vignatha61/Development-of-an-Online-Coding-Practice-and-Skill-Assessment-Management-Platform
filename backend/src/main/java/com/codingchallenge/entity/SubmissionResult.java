package com.codingchallenge.entity;

import com.codingchallenge.enums.SubmissionStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "submission_results")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SubmissionResult {

    // =========================================================
    // ID
    // =========================================================

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // =========================================================
    // SUBMISSION
    // =========================================================

    @ManyToOne(
            fetch = FetchType.LAZY,
            optional = false
    )
    @JoinColumn(
            name = "submission_id",
            nullable = false
    )
    private Submission submission;

    // =========================================================
    // TEST CASE
    // =========================================================

    @ManyToOne(
            fetch = FetchType.LAZY,
            optional = false
    )
    @JoinColumn(
            name = "test_case_id",
            nullable = false
    )
    private TestCase testCase;

    // =========================================================
    // RESULT STATUS
    // =========================================================

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SubmissionStatus status;

    // =========================================================
    // EXECUTION TIME
    // =========================================================

    @Column
    private Long executionTime;

    // =========================================================
    // MEMORY USED
    // =========================================================

    @Column
    private Long memoryUsed;

    // =========================================================
    // ACTUAL OUTPUT
    // =========================================================
    //
    // Expected output is intentionally NOT stored here.
    // It is obtained from TestCase.
    //
    // Hidden expected output is protected at the service layer
    // and is never returned to the frontend.
    // =========================================================

    @Column(columnDefinition = "TEXT")
    private String actualOutput;

    // =========================================================
    // ERROR MESSAGE
    // =========================================================

    @Column(columnDefinition = "TEXT")
    private String errorMessage;

    // =========================================================
    // CREATED AT
    // =========================================================

    @Column(nullable = false)
    private LocalDateTime createdAt;

    // =========================================================
    // AUTOMATIC TIMESTAMP
    // =========================================================

    @PrePersist
    protected void onCreate() {

        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}