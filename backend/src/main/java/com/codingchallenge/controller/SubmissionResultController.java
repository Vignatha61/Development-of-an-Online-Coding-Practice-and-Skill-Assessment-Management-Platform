package com.codingchallenge.controller;

import com.codingchallenge.dto.response.SubmissionResultResponse;
import com.codingchallenge.service.SubmissionResultService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/submission-results")
@RequiredArgsConstructor
public class SubmissionResultController {

    private final SubmissionResultService submissionResultService;

    // =========================================================
    // GET ALL TEST RESULTS FOR ONE SUBMISSION
    // =========================================================
    //
    // GET:
    // /api/submission-results/submission/{submissionId}
    //
    // Security/ownership validation is handled inside
    // SubmissionResultServiceImpl.
    // =========================================================

    @GetMapping("/submission/{submissionId}")
    public List<SubmissionResultResponse> getResultsBySubmissionId(
            @PathVariable Long submissionId
    ) {

        return submissionResultService
                .findResultsBySubmissionId(submissionId);
    }
}