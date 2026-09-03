package com.codingchallenge.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProblemHelpResponse {

    // =========================================================
    // PROBLEM
    // =========================================================

    private Long problemId;

    private String title;

    // =========================================================
    // HINTS
    // =========================================================

    private List<HintResponse> hints;

    private Integer totalHints;

    private Integer unlockedHints;

    // =========================================================
    // EDITORIAL
    // =========================================================

    private boolean editorialAvailable;

    private boolean editorialUnlocked;

    private String editorial;

    // =========================================================
    // ATTEMPTS
    // =========================================================

    private long failedAttempts;

    private Integer editorialUnlockAttempts;

    private boolean editorialEligible;

    // =========================================================
    // XP
    // =========================================================

    private Integer currentXp;

    private Integer hintCost;

    private Integer editorialCost;


    // =========================================================
    // HINT RESPONSE
    // =========================================================

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class HintResponse {

        private Integer index;

        private boolean unlocked;

        private String content;

        private Integer cost;
    }
}