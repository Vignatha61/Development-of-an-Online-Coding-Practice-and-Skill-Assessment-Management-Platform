package com.codingchallenge.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(
        name = "contest_problems",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_contest_problem",
                        columnNames = {
                                "contest_id",
                                "problem_id"
                        }
                ),
                @UniqueConstraint(
                        name = "uk_contest_order",
                        columnNames = {
                                "contest_id",
                                "order_index"
                        }
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ContestProblem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    // =========================================================
    // CONTEST
    // =========================================================

    @ManyToOne(
            fetch = FetchType.LAZY,
            optional = false
    )
    @JoinColumn(
            name = "contest_id",
            nullable = false
    )
    private Contest contest;


    // =========================================================
    // PROBLEM
    // =========================================================

    @ManyToOne(
            fetch = FetchType.LAZY,
            optional = false
    )
    @JoinColumn(
            name = "problem_id",
            nullable = false
    )
    private Problem problem;


    // =========================================================
    // ORDER
    // =========================================================

    @Column(
            name = "order_index",
            nullable = false
    )
    private Integer orderIndex;


    // =========================================================
    // POINTS
    // =========================================================

    @Column(
            nullable = false
    )
    @Builder.Default
    private Integer points = 100;
}