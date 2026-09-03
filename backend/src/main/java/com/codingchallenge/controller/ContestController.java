package com.codingchallenge.controller;

import com.codingchallenge.dto.request.ContestRequest;
import com.codingchallenge.dto.response.ContestResponse;
import com.codingchallenge.service.ContestService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/contests")
@RequiredArgsConstructor
public class ContestController {

    private final ContestService contestService;


    // =========================================================
    // ADMIN - CREATE CONTEST
    // =========================================================

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ContestResponse createContest(
            @Valid @RequestBody ContestRequest request
    ) {

        return contestService.createContest(
                request
        );
    }


    // =========================================================
    // ADMIN - UPDATE CONTEST
    // =========================================================

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ContestResponse updateContest(
            @PathVariable Long id,
            @Valid @RequestBody ContestRequest request
    ) {

        return contestService.updateContest(
                id,
                request
        );
    }


    // =========================================================
    // ADMIN - DELETE CONTEST
    // =========================================================

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public void deleteContest(
            @PathVariable Long id
    ) {

        contestService.deleteContest(id);
    }


    // =========================================================
    // USER - ALL CONTESTS
    // =========================================================

    @GetMapping
    public List<ContestResponse> getAllContests() {

        return contestService.getAllContests();
    }


    // =========================================================
    // USER - UPCOMING CONTESTS
    // =========================================================

    @GetMapping("/upcoming")
    public List<ContestResponse> getUpcomingContests() {

        return contestService.getUpcomingContests();
    }


    // =========================================================
    // USER - LIVE CONTESTS
    // =========================================================

    @GetMapping("/live")
    public List<ContestResponse> getLiveContests() {

        return contestService.getLiveContests();
    }


    // =========================================================
    // USER - COMPLETED CONTESTS
    // =========================================================

    @GetMapping("/completed")
    public List<ContestResponse> getCompletedContests() {

        return contestService.getCompletedContests();
    }


    // =========================================================
    // USER - CONTEST DETAILS
    // =========================================================

    @GetMapping("/{id}")
    public ContestResponse getContestById(
            @PathVariable Long id
    ) {

        return contestService.getContestById(id);
    }


    // =========================================================
    // USER - REGISTER
    // =========================================================

    @PostMapping("/{id}/register")
    public ContestResponse registerForContest(
            @PathVariable Long id
    ) {

        return contestService.registerForContest(
                id
        );
    }


    // =========================================================
    // USER - START CONTEST
    // =========================================================

    @PostMapping("/{id}/start")
    public ContestResponse startContest(
            @PathVariable Long id
    ) {

        return contestService.startContest(
                id
        );
    }


    // =========================================================
    // USER - CONTEST LEADERBOARD
    // =========================================================

    @GetMapping("/{id}/leaderboard")
    public List<ContestResponse> getContestLeaderboard(
            @PathVariable Long id
    ) {

        return contestService.getContestLeaderboard(
                id
        );
    }


    // =========================================================
    // USER - MY RESULT
    // =========================================================

    @GetMapping("/{id}/my-result")
    public ContestResponse getMyContestResult(
            @PathVariable Long id
    ) {

        return contestService.getMyContestResult(
                id
        );
    }


    // =========================================================
    // USER - CONTEST PROBLEM ACCESS
    // =========================================================

    @GetMapping("/{contestId}/problems/{problemId}")
    public ContestResponse getContestProblemAccess(
            @PathVariable Long contestId,
            @PathVariable Long problemId
    ) {

        return contestService.getContestProblemAccess(
                contestId,
                problemId
        );
    }
}