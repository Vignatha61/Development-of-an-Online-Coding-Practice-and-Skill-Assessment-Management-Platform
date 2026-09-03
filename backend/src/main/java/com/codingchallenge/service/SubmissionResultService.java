package com.codingchallenge.service;

import com.codingchallenge.dto.response.SubmissionResultResponse;

import java.util.List;

public interface SubmissionResultService {

    List<SubmissionResultResponse> findResultsBySubmissionId(
            Long submissionId
    );

}