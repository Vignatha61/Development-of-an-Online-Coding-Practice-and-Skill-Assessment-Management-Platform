package com.codingchallenge.dto.response;

import com.codingchallenge.enums.ContestStatus;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ContestResponse {

    // =========================================================
    // BASIC CONTEST INFORMATION
    // =========================================================

    private Long id;

    private String title;

    private String description;


    // =========================================================
    // CONTEST SCHEDULE
    // =========================================================

    private LocalDateTime startTime;

    private LocalDateTime endTime;

    private ContestStatus status;


    // =========================================================
    // CREATOR
    // =========================================================

    private Long createdById;

    private String createdByUsername;


    // =========================================================
    // COUNTS
    // =========================================================

    private Integer problemCount;

    private Integer participantCount;


    // =========================================================
    // CURRENT USER REGISTRATION
    // =========================================================

    @Builder.Default
    private Boolean registered = false;


    // =========================================================
    // CURRENT USER CONTEST STATE
    //
    // NOTE:
    // There is intentionally no started_at database column.
    //
    // The startContest endpoint returns started=true after
    // the user explicitly enters the contest.
    // =========================================================

    @Builder.Default
    private Boolean started = false;


    // =========================================================
    // CONTEST PROBLEMS
    // =========================================================

    private List<ContestProblemResponse> problems;


    // =========================================================
    // CURRENT USER RESULT
    // =========================================================

    private Integer currentUserScore;

    private Integer currentUserRank;


    // =========================================================
    // PRACTICE ACCESS
    // =========================================================

    @Builder.Default
    private Boolean practiceAvailable = false;

    private LocalDateTime practiceEndTime;


    // =========================================================
    // NESTED CONTEST PROBLEM RESPONSE
    // =========================================================

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ContestProblemResponse {

        // =====================================================
        // CONTEST-PROBLEM ID
        // =====================================================

        private Long id;


        // =====================================================
        // ORIGINAL PROBLEM ID
        // =====================================================

        private Long problemId;


        // =====================================================
        // PROBLEM INFORMATION
        // =====================================================

        private String title;

        private String difficulty;


        // =====================================================
        // CONTEST ORDER
        // =====================================================

        private Integer orderIndex;


        // =====================================================
        // CONTEST POINTS
        // =====================================================

        private Integer points;


        // =====================================================
        // CURRENT USER SOLVED STATE
        // =====================================================

        @Builder.Default
        private Boolean solved = false;


        // =====================================================
        // CURRENT USER LOCK STATE
        // =====================================================

        @Builder.Default
        private Boolean locked = false;
    }
}