package com.codingchallenge.service;

import com.codingchallenge.dto.response.EvaluationResult;

public interface TestCaseEvaluationService {

    EvaluationResult evaluate(Long submissionId);

}