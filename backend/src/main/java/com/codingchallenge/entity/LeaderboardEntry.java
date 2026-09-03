package com.codingchallenge.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "leaderboard_entries",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_leaderboard_user_period_language",
                        columnNames = {
                                "user_id",
                                "period_type",
                                "language"
                        }
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LeaderboardEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    // =========================================================
    // USER
    // =========================================================

    @ManyToOne(
            fetch = FetchType.LAZY,
            optional = false
    )
    @JoinColumn(
            name = "user_id",
            nullable = false
    )
    private User user;


    // =========================================================
    // PERIOD TYPE
    // =========================================================

    @Column(
            name = "period_type",
            nullable = false,
            length = 20
    )
    private String periodType;


    // =========================================================
    // LANGUAGE
    // =========================================================

    @Column(
            nullable = false,
            length = 30
    )
    private String language;


    // =========================================================
    // PROBLEMS SOLVED
    // =========================================================

    @Column(
            name = "problems_solved",
            nullable = false
    )
    @Builder.Default
    private Integer problemsSolved = 0;


    // =========================================================
    // TOTAL SUBMISSIONS
    // =========================================================

    @Column(
            name = "total_submissions",
            nullable = false
    )
    @Builder.Default
    private Integer totalSubmissions = 0;


    // =========================================================
    // ACCEPTED SUBMISSIONS
    // =========================================================

    @Column(
            name = "accepted_submissions",
            nullable = false
    )
    @Builder.Default
    private Integer acceptedSubmissions = 0;


    // =========================================================
    // ACCEPTANCE RATE
    // =========================================================

    @Column(
            name = "acceptance_rate",
            nullable = false
    )
    @Builder.Default
    private Double acceptanceRate = 0.0;


    // =========================================================
    // WEIGHTED SCORE
    // =========================================================

    @Column(
            name = "weighted_score",
            nullable = false
    )
    @Builder.Default
    private Double weightedScore = 0.0;


    // =========================================================
    // FASTEST ACCEPTED TIME
    // =========================================================

    @Column(
            name = "fastest_accepted_time"
    )
    private Long fastestAcceptedTime;


    // =========================================================
    // UPDATED AT
    // =========================================================

    @Column(
            name = "updated_at",
            nullable = false
    )
    @Builder.Default
    private LocalDateTime updatedAt =
            LocalDateTime.now();


    // =========================================================
    // NORMALIZE BEFORE SAVE
    // =========================================================

    @PrePersist
    @PreUpdate
    private void normalizeFields() {

        if (periodType != null) {

            periodType =
                    periodType
                            .trim()
                            .toUpperCase();

        }

        if (language != null) {

            language =
                    language
                            .trim()
                            .toLowerCase();

        }

        if (updatedAt == null) {

            updatedAt =
                    LocalDateTime.now();

        }

    }
}