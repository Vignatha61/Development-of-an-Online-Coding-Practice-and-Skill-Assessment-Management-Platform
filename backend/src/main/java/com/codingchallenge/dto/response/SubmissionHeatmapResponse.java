package com.codingchallenge.dto.response;

import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SubmissionHeatmapResponse {

    // =========================================================
    // SUMMARY
    // =========================================================

    private int totalSubmissions;

    private int activeDays;

    private int currentStreak;

    private int longestStreak;

    // =========================================================
    // DAILY ACTIVITY
    // =========================================================

    private List<DailyActivity> activity;


    // =========================================================
    // DAILY ACTIVITY
    // =========================================================

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class DailyActivity {

        private String date;

        private int submissionCount;
    }
}