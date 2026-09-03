package com.codingchallenge.controller;

import com.codingchallenge.dto.response.ContestResultsResponse;
import com.codingchallenge.service.ContestResultsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/contests")
@RequiredArgsConstructor
public class ContestResultsController {


    private final ContestResultsService contestResultsService;


    // =========================================================
    // CONTEST RESULTS
    // =========================================================

    @GetMapping("/{contestId}/results")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ContestResultsResponse> getContestResults(
            @PathVariable Long contestId
    ) {

        return ResponseEntity.ok(
                contestResultsService.getContestResults(
                        contestId
                )
        );
    }
}