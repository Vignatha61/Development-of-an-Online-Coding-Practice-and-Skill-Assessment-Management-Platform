package com.codingchallenge.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "contest_participants",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_contest_participant",
                        columnNames = {
                                "contest_id",
                                "user_id"
                        }
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ContestParticipant {

    // =========================================================
    // PRIMARY KEY
    // =========================================================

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
    // SCORE
    // =========================================================

    @Column(
            nullable = false
    )
    @Builder.Default
    private Integer score = 0;


    // =========================================================
    // RANK
    // =========================================================

    @Column
    private Integer rank;


    // =========================================================
    // JOIN TIME
    // =========================================================

    @Column(
            name = "joined_at",
            nullable = false
    )
    @Builder.Default
    private LocalDateTime joinedAt = LocalDateTime.now();


    // =========================================================
    // JPA CALLBACK
    // =========================================================

    @PrePersist
    private void prePersist() {

        if (joinedAt == null) {
            joinedAt = LocalDateTime.now();
        }

        if (score == null) {
            score = 0;
        }
    }
}