package com.codingchallenge.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "test_cases",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_testcase_problem_input_output",
                        columnNames = {
                                "problem_id",
                                "input",
                                "expected_output"
                        }
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestCase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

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
    // INPUT
    // =========================================================

    @Column(
            name = "input",
            columnDefinition = "TEXT",
            nullable = false
    )
    private String input;

    // =========================================================
    // EXPECTED OUTPUT
    // =========================================================

    @Column(
            name = "expected_output",
            columnDefinition = "TEXT",
            nullable = false
    )
    private String expectedOutput;

    // =========================================================
    // HIDDEN
    // =========================================================

    @Column(
            name = "hidden",
            nullable = false
    )
    @Builder.Default
    private Boolean hidden = false;

    // =========================================================
    // ORDER INDEX
    // =========================================================

    @Column(
            name = "order_index",
            nullable = false
    )
    private Integer orderIndex;

    // =========================================================
    // TIME LIMIT
    // Long = milliseconds
    // =========================================================

    @Column(
            name = "time_limit"
    )
    private Long timeLimit;

    // =========================================================
    // MEMORY LIMIT
    // Long = MB
    // =========================================================

    @Column(
            name = "memory_limit"
    )
    private Long memoryLimit;

    // =========================================================
    // EXPLANATION
    // =========================================================

    @Column(
            name = "explanation",
            columnDefinition = "TEXT"
    )
    private String explanation;

    // =========================================================
    // CREATED AT
    // =========================================================

    @Column(
            name = "created_at",
            nullable = false
    )
    @Builder.Default
    private LocalDateTime createdAt =
            LocalDateTime.now();
}