package com.codingchallenge.service;

import com.codingchallenge.dto.request.SubmissionRequest;
import com.codingchallenge.dto.response.RunSampleResponse;
import com.codingchallenge.dto.response.SubmissionResponse;

import java.util.List;

public interface SubmissionService {

    // =========================================================
    // CREATE SUBMISSION
    // =========================================================

    SubmissionResponse createSubmission(
            SubmissionRequest request
    );

    // =========================================================
    // RUN SAMPLE TEST CASES
    // =========================================================

    RunSampleResponse runSampleTests(
            Long problemId,
            String sourceCode,
            String language
    );

    // =========================================================
    // ADMIN
    // =========================================================

    List<SubmissionResponse> getAllSubmissions();

    // =========================================================
    // SINGLE SUBMISSION
    // =========================================================

    SubmissionResponse getSubmissionById(
            Long id
    );

    // =========================================================
    // USER SUBMISSIONS
    // =========================================================

    List<SubmissionResponse> getSubmissionsByUser(
            Long userId
    );

    // =========================================================
    // PROBLEM SUBMISSIONS
    // =========================================================

    List<SubmissionResponse> getSubmissionsByProblem(
            Long problemId
    );
}