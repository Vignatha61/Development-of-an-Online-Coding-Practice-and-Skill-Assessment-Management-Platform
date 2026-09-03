package com.codingchallenge.service;

import com.codingchallenge.dto.response.ContestResultsResponse;

public interface ContestResultsService {

    ContestResultsResponse getContestResults(
            Long contestId
    );
}