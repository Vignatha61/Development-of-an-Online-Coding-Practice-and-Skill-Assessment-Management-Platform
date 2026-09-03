package com.codingchallenge.service.impl;

import com.codingchallenge.dto.response.SubmissionResultResponse;
import com.codingchallenge.entity.Submission;
import com.codingchallenge.entity.SubmissionResult;
import com.codingchallenge.entity.User;
import com.codingchallenge.exception.ResourceNotFoundException;
import com.codingchallenge.repository.SubmissionRepository;
import com.codingchallenge.repository.SubmissionResultRepository;
import com.codingchallenge.repository.UserRepository;
import com.codingchallenge.service.SubmissionResultService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class SubmissionResultServiceImpl
        implements SubmissionResultService {

    private final SubmissionResultRepository submissionResultRepository;
    private final SubmissionRepository submissionRepository;
    private final UserRepository userRepository;

    @Override
    public List<SubmissionResultResponse> findResultsBySubmissionId(
            Long submissionId
    ) {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()) {

            throw new RuntimeException(
                    "User is not authenticated"
            );
        }

        String email =
                authentication.getName();

        User currentUser =
                userRepository.findByEmail(email)
                        .orElseThrow(
                                () -> new ResourceNotFoundException(
                                        "User not found"
                                )
                        );

        Submission submission =
                submissionRepository.findById(submissionId)
                        .orElseThrow(
                                () -> new ResourceNotFoundException(
                                        "Submission not found"
                                )
                        );

        boolean isAdmin =
                currentUser.getRole() != null
                        && currentUser.getRole()
                        .name()
                        .equals("ADMIN");

        boolean isOwner =
                submission.getUser() != null
                        && submission.getUser()
                        .getId()
                        .equals(currentUser.getId());

        if (!isAdmin && !isOwner) {

            throw new RuntimeException(
                    "You are not authorized to view these results"
            );
        }

        return submissionResultRepository
                .findBySubmissionIdOrderByTestCaseOrderIndexAsc(
                        submissionId
                )
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    private SubmissionResultResponse mapToResponse(
            SubmissionResult result
    ) {

        boolean hidden =
                result.getTestCase() != null
                        && Boolean.TRUE.equals(
                        result.getTestCase().getHidden()
                );

        String expectedOutput = null;
        String actualOutput = null;
        String errorMessage = null;

        /*
         * IMPORTANT:
         * Never expose hidden test-case output.
         */
        if (!hidden) {

            expectedOutput =
                    result.getTestCase()
                            .getExpectedOutput();

            actualOutput =
                    result.getActualOutput();

            errorMessage =
                    result.getErrorMessage();
        }

        boolean passed =
                result.getStatus() != null
                        && result.getStatus()
                        .name()
                        .equals("ACCEPTED");

        return SubmissionResultResponse.builder()

                .id(
                        result.getId()
                )

                .submissionId(
                        result.getSubmission()
                                .getId()
                )

                .testCaseId(
                        result.getTestCase()
                                .getId()
                )

                .orderIndex(
                        result.getTestCase()
                                .getOrderIndex()
                )

                .hidden(
                        hidden
                )

                .status(
                        result.getStatus()
                )

                .passed(
                        passed
                )

                .executionTime(
                        result.getExecutionTime()
                )

                .memoryUsed(
                        result.getMemoryUsed()
                )

                .expectedOutput(
                        expectedOutput
                )

                .actualOutput(
                        actualOutput
                )

                .errorMessage(
                        errorMessage
                )

                .build();
    }
}