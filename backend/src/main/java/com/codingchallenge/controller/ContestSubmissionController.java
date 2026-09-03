package com.codingchallenge.controller;

import com.codingchallenge.dto.request.ContestSubmissionRequest;
import com.codingchallenge.dto.response.ContestSubmissionHistoryResponse;
import com.codingchallenge.dto.response.ContestSubmissionResponse;
import com.codingchallenge.dto.response.RunSampleResponse;
import com.codingchallenge.entity.Contest;
import com.codingchallenge.entity.User;
import com.codingchallenge.exception.ResourceNotFoundException;
import com.codingchallenge.repository.ContestParticipantRepository;
import com.codingchallenge.repository.ContestRepository;
import com.codingchallenge.repository.UserRepository;
import com.codingchallenge.service.ContestSubmissionService;
import com.codingchallenge.service.SubmissionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/contests")
@RequiredArgsConstructor
public class ContestSubmissionController {

    private final ContestRepository contestRepository;

    private final ContestParticipantRepository participantRepository;

    private final UserRepository userRepository;

    private final ContestSubmissionService contestSubmissionService;

    private final SubmissionService submissionService;


    // =========================================================
    // SUBMIT CONTEST SOLUTION
    // =========================================================

    @PostMapping("/{contestId}/submit")
    @ResponseStatus(HttpStatus.CREATED)
    public ContestSubmissionResponse submitContestSolution(

            @PathVariable Long contestId,

            @Valid
            @RequestBody ContestSubmissionRequest request
    ) {

        // -----------------------------------------------------
        // VALIDATE CONTEST ID
        // -----------------------------------------------------

        if (contestId == null) {

            throw new IllegalArgumentException(
                    "Contest ID is required."
            );
        }

        // -----------------------------------------------------
        // VALIDATE REQUEST
        // -----------------------------------------------------

        if (request == null) {

            throw new IllegalArgumentException(
                    "Submission request is required."
            );
        }

        // -----------------------------------------------------
        // VALIDATE PROBLEM ID
        // -----------------------------------------------------

        if (request.getProblemId() == null) {

            throw new IllegalArgumentException(
                    "Problem ID is required."
            );
        }

        // -----------------------------------------------------
        // VALIDATE SOURCE CODE
        // -----------------------------------------------------

        if (request.getSourceCode() == null
                || request.getSourceCode().isBlank()) {

            throw new IllegalArgumentException(
                    "Source code is required."
            );
        }

        // -----------------------------------------------------
        // VALIDATE LANGUAGE
        // -----------------------------------------------------

        if (request.getLanguage() == null
                || request.getLanguage().isBlank()) {

            throw new IllegalArgumentException(
                    "Programming language is required."
            );
        }

        /*
         * IMPORTANT:
         *
         * The contest ID in the URL is authoritative.
         *
         * Example:
         *
         * POST /api/contests/15/submit
         *
         * The contest ID is 15.
         *
         * We do NOT trust a contestId supplied by the frontend
         * request body.
         */
        request.setContestId(contestId);

        // -----------------------------------------------------
        // SUBMIT
        // -----------------------------------------------------

        return contestSubmissionService.submit(
                request
        );
    }


    // =========================================================
    // RUN CONTEST SAMPLE TESTS
    // =========================================================

    @PostMapping("/{contestId}/run")
    public RunSampleResponse runContestSamples(

            @PathVariable Long contestId,

            @RequestBody ContestRunRequest request
    ) {

        // -----------------------------------------------------
        // VALIDATE CONTEST ID
        // -----------------------------------------------------

        if (contestId == null) {

            throw new IllegalArgumentException(
                    "Contest ID is required."
            );
        }

        // -----------------------------------------------------
        // VALIDATE REQUEST
        // -----------------------------------------------------

        if (request == null) {

            throw new IllegalArgumentException(
                    "Run request is required."
            );
        }

        // -----------------------------------------------------
        // VALIDATE PROBLEM
        // -----------------------------------------------------

        if (request.problemId() == null) {

            throw new IllegalArgumentException(
                    "Problem ID is required."
            );
        }

        // -----------------------------------------------------
        // VALIDATE SOURCE CODE
        // -----------------------------------------------------

        if (request.sourceCode() == null
                || request.sourceCode().isBlank()) {

            throw new IllegalArgumentException(
                    "Source code is required."
            );
        }

        // -----------------------------------------------------
        // VALIDATE LANGUAGE
        // -----------------------------------------------------

        if (request.language() == null
                || request.language().isBlank()) {

            throw new IllegalArgumentException(
                    "Programming language is required."
            );
        }

        // -----------------------------------------------------
        // FIND CONTEST
        // -----------------------------------------------------

        Contest contest =
                contestRepository
                        .findById(contestId)
                        .orElseThrow(
                                () -> new ResourceNotFoundException(
                                        "Contest not found."
                                )
                        );

        // -----------------------------------------------------
        // CURRENT USER
        // -----------------------------------------------------

        User user =
                getAuthenticatedUser();

        // -----------------------------------------------------
        // USER MUST BE REGISTERED
        // -----------------------------------------------------

        boolean registered =
                participantRepository
                        .existsByContestIdAndUserId(
                                contestId,
                                user.getId()
                        );

        if (!registered) {

            throw new SecurityException(
                    "You must register for the contest first."
            );
        }

        // -----------------------------------------------------
        // CONTEST MUST BE LIVE
        // -----------------------------------------------------

        LocalDateTime now =
                LocalDateTime.now();

        if (contest.getStartTime() == null
                || contest.getEndTime() == null) {

            throw new IllegalStateException(
                    "Contest schedule is not configured."
            );
        }

        if (now.isBefore(
                contest.getStartTime()
        )) {

            throw new IllegalStateException(
                    "Contest has not started yet."
            );
        }

        if (!now.isBefore(
                contest.getEndTime()
        )) {

            throw new IllegalStateException(
                    "Contest has ended."
            );
        }

        // -----------------------------------------------------
        // PROBLEM MUST BELONG TO CONTEST
        // -----------------------------------------------------

        boolean problemBelongsToContest =
                contest.getProblems() != null
                        && contest.getProblems()
                        .stream()
                        .anyMatch(
                                contestProblem ->
                                        contestProblem.getProblem() != null
                                                && contestProblem
                                                .getProblem()
                                                .getId()
                                                .equals(
                                                        request.problemId()
                                                )
                        );

        if (!problemBelongsToContest) {

            throw new IllegalArgumentException(
                    "This problem does not belong to the selected contest."
            );
        }

        // -----------------------------------------------------
        // RUN VISIBLE TEST CASES ONLY
        // -----------------------------------------------------

        return submissionService.runSampleTests(
                request.problemId(),
                request.sourceCode(),
                request.language()
        );
    }


    // =========================================================
    // GET MY CONTEST SUBMISSIONS
    // =========================================================

    @GetMapping("/{contestId}/submissions")
    public List<ContestSubmissionHistoryResponse>
    getMyContestSubmissions(
            @PathVariable Long contestId
    ) {

        if (contestId == null) {

            throw new IllegalArgumentException(
                    "Contest ID is required."
            );
        }

        return contestSubmissionService
                .getMyContestSubmissions(
                        contestId
                );
    }


    // =========================================================
    // GET MY PROBLEM SUBMISSIONS
    // =========================================================

    @GetMapping("/{contestId}/problems/{problemId}/submissions")
    public List<ContestSubmissionHistoryResponse>
    getMyProblemSubmissions(

            @PathVariable Long contestId,

            @PathVariable Long problemId
    ) {

        if (contestId == null) {

            throw new IllegalArgumentException(
                    "Contest ID is required."
            );
        }

        if (problemId == null) {

            throw new IllegalArgumentException(
                    "Problem ID is required."
            );
        }

        return contestSubmissionService
                .getMyProblemSubmissions(
                        contestId,
                        problemId
                );
    }


    // =========================================================
    // GET MY SINGLE CONTEST SUBMISSION
    // =========================================================

    @GetMapping("/submissions/{submissionId}")
    public ContestSubmissionResponse getSubmission(
            @PathVariable Long submissionId
    ) {

        if (submissionId == null) {

            throw new IllegalArgumentException(
                    "Submission ID is required."
            );
        }

        return contestSubmissionService
                .getSubmissionById(
                        submissionId
                );
    }


    // =========================================================
    // GET AUTHENTICATED USER
    // =========================================================

    private User getAuthenticatedUser() {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        // -----------------------------------------------------
        // AUTHENTICATION CHECK
        // -----------------------------------------------------

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getName() == null
                || authentication.getName().isBlank()) {

            throw new SecurityException(
                    "User is not authenticated."
            );
        }

        // -----------------------------------------------------
        // AUTHENTICATED IDENTITY
        // -----------------------------------------------------

        String identity =
                authentication.getName();

        // -----------------------------------------------------
        // FIND BY USERNAME
        // -----------------------------------------------------

        return userRepository
                .findByUsername(identity)
                .orElseGet(
                        () ->
                                userRepository
                                        .findByEmail(identity)
                                        .orElseThrow(
                                                () ->
                                                        new ResourceNotFoundException(
                                                                "Current user not found."
                                                        )
                                        )
                );
    }


    // =========================================================
    // CONTEST RUN REQUEST
    // =========================================================

    public record ContestRunRequest(

            Long problemId,

            String sourceCode,

            String language

    ) {
    }
}