package com.codingchallenge.service;

import com.codingchallenge.dto.response.LeaderboardResponse;
import com.codingchallenge.entity.Submission;

import java.util.List;

public interface LeaderboardService {

    void updateLeaderboard(
            Submission submission
    );

    List<LeaderboardResponse> getGlobalLeaderboard();

    List<LeaderboardResponse> getWeeklyLeaderboard();

    List<LeaderboardResponse> getLanguageLeaderboard(
            String language
    );

    LeaderboardResponse getCurrentUserGlobalRank();
}