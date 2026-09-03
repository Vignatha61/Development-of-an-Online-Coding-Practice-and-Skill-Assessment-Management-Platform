package com.codingchallenge.service;

import com.codingchallenge.dto.request.ContestSubmissionRequest;
import com.codingchallenge.dto.response.ContestSubmissionHistoryResponse;
import com.codingchallenge.dto.response.ContestSubmissionResponse;

import java.util.List;

public interface ContestSubmissionService {

    // =========================================================
    // SUBMIT CONTEST SOLUTION
    // =========================================================

    ContestSubmissionResponse submit(
            ContestSubmissionRequest request
    );

    // =========================================================
    // GET ONE SUBMISSION
    // =========================================================

    ContestSubmissionResponse getSubmissionById(
            Long submissionId
    );

    // =========================================================
    // MY CONTEST SUBMISSIONS
    // =========================================================

    List<ContestSubmissionHistoryResponse>
    getMyContestSubmissions(
            Long contestId
    );

    // =========================================================
    // MY PROBLEM SUBMISSIONS
    // =========================================================

    List<ContestSubmissionHistoryResponse>
    getMyProblemSubmissions(
            Long contestId,
            Long problemId
    );
}