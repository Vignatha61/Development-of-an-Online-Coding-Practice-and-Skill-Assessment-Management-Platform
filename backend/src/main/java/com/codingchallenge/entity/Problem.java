package com.codingchallenge.entity;

import com.codingchallenge.enums.Difficulty;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "problems"
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Problem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // =========================================================
    // BASIC INFORMATION
    // =========================================================

    @Column(nullable = false)
    private String title;

    @Column(
            columnDefinition = "TEXT",
            nullable = false
    )
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Difficulty difficulty;

    @Column(length = 100)
    private String topic;

    @Column(length = 255)
    private String tags;

    // =========================================================
    // SOLUTION INFORMATION
    // =========================================================

    @Column(columnDefinition = "TEXT")
    private String approach;

    @Column(columnDefinition = "TEXT")
    private String inputFormat;

    @Column(columnDefinition = "TEXT")
    private String outputFormat;

    @Column(columnDefinition = "TEXT")
    private String constraints;

    // =========================================================
    // SAMPLE
    // =========================================================

    @Column(columnDefinition = "TEXT")
    private String sampleInput;

    @Column(columnDefinition = "TEXT")
    private String sampleOutput;

    // =========================================================
    // STARTER CODE
    // =========================================================

    @Column(columnDefinition = "TEXT")
    private String javaStarterCode;

    @Column(columnDefinition = "TEXT")
    private String pythonStarterCode;

    @Column(columnDefinition = "TEXT")
    private String cppStarterCode;

    @Column(columnDefinition = "TEXT")
    private String javascriptStarterCode;

    // =========================================================
    // CREATED TIME
    // =========================================================

    @Column(nullable = false)
    private LocalDateTime createdAt;

    // =========================================================
    // HINT
    // =========================================================

    @Column(columnDefinition = "TEXT")
    private String hints;

    // =========================================================
    // EDITORIAL
    // =========================================================

    @Column(columnDefinition = "TEXT")
    private String editorial;

    // =========================================================
    // EDITORIAL UNLOCK
    // =========================================================

    @Builder.Default
    @Column(nullable = false)
    private Integer editorialUnlockAttempts = 3;
}