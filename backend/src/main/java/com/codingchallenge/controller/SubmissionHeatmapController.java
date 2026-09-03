package com.codingchallenge.controller;

import com.codingchallenge.dto.response.SubmissionHeatmapResponse;
import com.codingchallenge.service.SubmissionHeatmapService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/progress")
@RequiredArgsConstructor
public class SubmissionHeatmapController {

    private final SubmissionHeatmapService submissionHeatmapService;


    // =========================================================
    // CURRENT USER SUBMISSION HEATMAP
    // =========================================================

    @GetMapping("/heatmap")
    public SubmissionHeatmapResponse getCurrentUserHeatmap() {

        return submissionHeatmapService
                .getCurrentUserHeatmap();
    }
}