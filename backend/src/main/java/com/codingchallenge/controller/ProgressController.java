package com.codingchallenge.controller;

import com.codingchallenge.dto.response.ProgressResponse;
import com.codingchallenge.service.ProgressService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/progress")
@RequiredArgsConstructor
public class ProgressController {

    private final ProgressService progressService;


    // =========================================================
    // CURRENT USER PROGRESS
    // =========================================================

    @GetMapping
    public ProgressResponse getCurrentUserProgress() {

        return progressService
                .getCurrentUserProgress();
    }
}