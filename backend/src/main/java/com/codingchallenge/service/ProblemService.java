package com.codingchallenge.service;

import com.codingchallenge.dto.request.ProblemRequest;
import com.codingchallenge.dto.response.ProblemPageResponse;
import com.codingchallenge.dto.response.ProblemResponse;

import java.util.List;

public interface ProblemService {

    // =========================================================
    // PROBLEM MANAGEMENT
    // =========================================================

    ProblemResponse createProblem(
            ProblemRequest request
    );

    List<ProblemResponse> getAllProblems();

    ProblemResponse getProblemById(
            Long id
    );

    ProblemResponse updateProblem(
            Long id,
            ProblemRequest request
    );

    void deleteProblem(
            Long id
    );


    // =========================================================
    // SEARCH / FILTER
    // =========================================================

    List<ProblemResponse> search(
            String keyword
    );

    List<ProblemResponse> filterByDifficulty(
            String difficulty
    );

    List<ProblemResponse> filterByTopic(
            String topic
    );


    // =========================================================
    // PAGINATED PROBLEM BROWSER
    // =========================================================

    ProblemPageResponse browseProblems(
            String status,
            String difficulty,
            String topic,
            String keyword,
            int page,
            int size,
            String sortBy,
            String sortDirection
    );
}