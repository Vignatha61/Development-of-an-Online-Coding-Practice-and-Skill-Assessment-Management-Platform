package com.codingchallenge.service;

import com.codingchallenge.dto.response.RunSampleResponse;
import com.codingchallenge.entity.ContestSubmission;
import com.codingchallenge.entity.Submission;

public interface CodeExecutionService {

    // =========================================================
    // NORMAL SUBMISSION EXECUTION
    // =========================================================

    Submission executeSubmission(
            Submission submission
    );

    // =========================================================
    // CONTEST SUBMISSION EXECUTION
    // =========================================================

    ContestSubmission executeContestSubmission(
            ContestSubmission submission
    );

    // =========================================================
    // RUN VISIBLE SAMPLE TEST CASES
    // =========================================================

    RunSampleResponse runSampleTests(
            Long problemId,
            String sourceCode,
            String language
    );
}