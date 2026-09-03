package com.codingchallenge.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
        name = "contests",
        indexes = {
                @Index(
                        name = "idx_contests_start_time",
                        columnList = "start_time"
                ),
                @Index(
                        name = "idx_contests_end_time",
                        columnList = "end_time"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Contest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    // =========================================================
    // BASIC INFORMATION
    // =========================================================

    @Column(
            nullable = false,
            length = 150
    )
    private String title;


    @Column(
            columnDefinition = "TEXT"
    )
    private String description;


    // =========================================================
    // SCHEDULE
    // =========================================================

    @Column(
            name = "start_time",
            nullable = false
    )
    private LocalDateTime startTime;


    @Column(
            name = "end_time",
            nullable = false
    )
    private LocalDateTime endTime;


    // =========================================================
    // CREATOR
    // =========================================================

    @ManyToOne(
            fetch = FetchType.LAZY,
            optional = false
    )
    @JoinColumn(
            name = "created_by",
            nullable = false
    )
    private User createdBy;


    // =========================================================
    // PROBLEMS
    // =========================================================

    @OneToMany(
            mappedBy = "contest",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    @OrderBy("orderIndex ASC")
    @Builder.Default
    private List<ContestProblem> problems =
            new ArrayList<>();


    // =========================================================
    // PARTICIPANTS
    // =========================================================

    @OneToMany(
            mappedBy = "contest",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    @Builder.Default
    private List<ContestParticipant> participants =
            new ArrayList<>();


    // =========================================================
    // CREATED / UPDATED
    // =========================================================

    @Column(
            name = "created_at",
            nullable = false
    )
    @Builder.Default
    private LocalDateTime createdAt =
            LocalDateTime.now();


    @Column(
            name = "updated_at",
            nullable = false
    )
    @Builder.Default
    private LocalDateTime updatedAt =
            LocalDateTime.now();


    // =========================================================
    // VALIDATION
    // =========================================================

    @PrePersist
    private void prePersist() {

        LocalDateTime now =
                LocalDateTime.now();

        if (createdAt == null) {
            createdAt = now;
        }

        if (updatedAt == null) {
            updatedAt = now;
        }
    }


    @PreUpdate
    private void preUpdate() {

        updatedAt =
                LocalDateTime.now();
    }
}