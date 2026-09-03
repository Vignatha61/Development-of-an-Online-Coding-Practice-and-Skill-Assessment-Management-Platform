package com.codingchallenge.controller;

import com.codingchallenge.dto.response.LeaderboardResponse;
import com.codingchallenge.service.LeaderboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/leaderboard")
@RequiredArgsConstructor
public class LeaderboardController {

    private final LeaderboardService leaderboardService;


    // =========================================================
    // GLOBAL LEADERBOARD
    // =========================================================

    @GetMapping("/global")
    public List<LeaderboardResponse>
    getGlobalLeaderboard() {

        return leaderboardService
                .getGlobalLeaderboard();
    }


    // =========================================================
    // WEEKLY LEADERBOARD
    // =========================================================

    @GetMapping("/weekly")
    public List<LeaderboardResponse>
    getWeeklyLeaderboard() {

        return leaderboardService
                .getWeeklyLeaderboard();
    }


    // =========================================================
    // LANGUAGE LEADERBOARD
    // =========================================================

    @GetMapping("/{language}")
    public List<LeaderboardResponse>
    getLanguageLeaderboard(
            @PathVariable String language
    ) {

        return leaderboardService
                .getLanguageLeaderboard(
                        language
                );
    }


    // =========================================================
    // CURRENT USER GLOBAL RANK
    // =========================================================

    @GetMapping("/me")
    public LeaderboardResponse
    getCurrentUserGlobalRank() {

        return leaderboardService
                .getCurrentUserGlobalRank();
    }
}