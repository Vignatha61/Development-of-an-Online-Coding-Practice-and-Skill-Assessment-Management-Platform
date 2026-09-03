package com.codingchallenge.dto.response;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class ProgressResponse {

    // =========================================================
    // PROBLEM COUNTS
    // =========================================================

    private int totalProblems;

    private int problemsSolved;

    private int problemsAttempted;

    private int problemsRemaining;


    // =========================================================
    // DIFFICULTY PROGRESS
    // =========================================================

    private int easySolved;

    private int mediumSolved;

    private int hardSolved;


    // =========================================================
    // SUBMISSION STATISTICS
    // =========================================================

    private int totalSubmissions;

    private int acceptedSubmissions;

    private int failedSubmissions;

    private double acceptanceRate;


    // =========================================================
    // USER XP
    // =========================================================

    private int xp;


    // =========================================================
    // EXECUTION STATISTICS
    // =========================================================

    private long totalExecutionTime;

    private long fastestExecutionTime;


    // =========================================================
    // LANGUAGE STATISTICS
    // =========================================================

    private List<LanguageProgress> languageProgress;


    // =========================================================
    // RECENT SUBMISSIONS
    // =========================================================

    private List<RecentSubmission> recentSubmissions;


    // =========================================================
    // LANGUAGE PROGRESS
    // =========================================================

    @Data
    @Builder
    public static class LanguageProgress {

        private String language;

        private int totalSubmissions;

        private int acceptedSubmissions;

        private double acceptanceRate;
    }


    // =========================================================
    // RECENT SUBMISSION
    // =========================================================

    @Data
    @Builder
    public static class RecentSubmission {

        private Long submissionId;

        private Long problemId;

        private String problemTitle;

        private String language;

        private String status;

        private Long executionTime;

        private Long memoryUsed;

        private String submittedAt;
    }
}