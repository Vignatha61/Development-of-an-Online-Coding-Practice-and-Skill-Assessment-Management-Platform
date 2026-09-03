package com.codingchallenge.service.impl;

import com.codingchallenge.dto.response.EvaluationResult;
import com.codingchallenge.entity.Submission;
import com.codingchallenge.enums.SubmissionStatus;
import com.codingchallenge.repository.SubmissionRepository;
import com.codingchallenge.service.TestCaseEvaluationService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class TestCaseEvaluationServiceImpl
        implements TestCaseEvaluationService {


    private final SubmissionRepository submissionRepository;


    @Override
    public EvaluationResult evaluate(Long submissionId) {


        Submission submission =
                submissionRepository.findById(submissionId)
                        .orElseThrow(
                                () -> new RuntimeException(
                                        "Submission not found"
                                )
                        );


        boolean accepted =
                submission.getStatus()
                        == SubmissionStatus.ACCEPTED;


        return EvaluationResult.builder()

                .accepted(accepted)

                .passedTestCases(
                        submission.getPassedTestCases()
                )

                .totalTestCases(
                        submission.getTotalTestCases()
                )

                .finalStatus(
                        submission.getStatus().name()
                )

                .build();
    }
}