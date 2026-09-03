package com.codingchallenge.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "problem_unlocks",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_user_problem_content",
                        columnNames = {
                                "user_id",
                                "problem_id",
                                "content_type",
                                "content_index"
                        }
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProblemUnlock {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // =========================================================
    // USER
    // =========================================================

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    // =========================================================
    // PROBLEM
    // =========================================================

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "problem_id", nullable = false)
    private Problem problem;

    // =========================================================
    // CONTENT TYPE
    // =========================================================

    @Column(name = "content_type", nullable = false, length = 20)
    private String contentType;

    /*
        HINT
        EDITORIAL
    */

    // =========================================================
    // CONTENT INDEX
    // =========================================================

    @Column(name = "content_index", nullable = false)
    private Integer contentIndex;

    /*
        For hints:

        0 = first hint
        1 = second hint
        2 = third hint

        For editorial:

        0 = editorial
    */

    // =========================================================
    // TIMESTAMP
    // =========================================================

    @Column(nullable = false)
    private LocalDateTime unlockedAt;
}