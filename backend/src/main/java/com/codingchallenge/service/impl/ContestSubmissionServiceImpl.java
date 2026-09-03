package com.codingchallenge.service.impl;

import com.codingchallenge.dto.request.ContestSubmissionRequest;
import com.codingchallenge.dto.response.ContestSubmissionHistoryResponse;
import com.codingchallenge.dto.response.ContestSubmissionResponse;
import com.codingchallenge.entity.Contest;
import com.codingchallenge.entity.ContestParticipant;
import com.codingchallenge.entity.ContestProblem;
import com.codingchallenge.entity.ContestSubmission;
import com.codingchallenge.entity.Problem;
import com.codingchallenge.entity.User;
import com.codingchallenge.enums.ContestStatus;
import com.codingchallenge.enums.SubmissionStatus;
import com.codingchallenge.exception.ResourceNotFoundException;
import com.codingchallenge.repository.ContestParticipantRepository;
import com.codingchallenge.repository.ContestRepository;
import com.codingchallenge.repository.ContestSubmissionRepository;
import com.codingchallenge.repository.ProblemRepository;
import com.codingchallenge.repository.UserRepository;
import com.codingchallenge.service.CodeExecutionService;
import com.codingchallenge.service.ContestSubmissionService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class ContestSubmissionServiceImpl
        implements ContestSubmissionService {

    private final ContestRepository contestRepository;

    private final ContestParticipantRepository participantRepository;

    private final ContestSubmissionRepository contestSubmissionRepository;

    private final ProblemRepository problemRepository;

    private final UserRepository userRepository;

    private final CodeExecutionService codeExecutionService;

    // =========================================================
    // SUBMIT
    // =========================================================

    @Override
    public ContestSubmissionResponse submit(
            ContestSubmissionRequest request
    ) {

        validateRequest(request);

        User user = getAuthenticatedUser();

        Contest contest =
                contestRepository
                        .findById(request.getContestId())
                        .orElseThrow(
                                () -> new ResourceNotFoundException(
                                        "Contest not found."
                                )
                        );

        // -----------------------------------------------------
        // CONTEST MUST BE LIVE
        // -----------------------------------------------------

        ContestStatus status =
                getContestStatus(contest);

        if (status != ContestStatus.LIVE) {

            throw new IllegalStateException(
                    status == ContestStatus.UPCOMING
                            ? "Contest has not started yet."
                            : status == ContestStatus.COMPLETED
                            ? "Contest has already ended."
                            : "Submissions are not allowed for this contest."
            );
        }

        // -----------------------------------------------------
        // PARTICIPANT
        // -----------------------------------------------------

        ContestParticipant participant =
                participantRepository
                        .findByContestIdAndUserId(
                                contest.getId(),
                                user.getId()
                        )
                        .orElseThrow(
                                () -> new IllegalStateException(
                                        "You must register for the contest before submitting."
                                )
                        );

        // -----------------------------------------------------
        // PROBLEM
        // -----------------------------------------------------

        Problem problem =
                problemRepository
                        .findById(request.getProblemId())
                        .orElseThrow(
                                () -> new ResourceNotFoundException(
                                        "Problem not found."
                                )
                        );

        // -----------------------------------------------------
        // CONTEST PROBLEM
        // -----------------------------------------------------

        ContestProblem contestProblem =
                findContestProblem(
                        contest,
                        problem
                );

        // -----------------------------------------------------
        // LANGUAGE
        // -----------------------------------------------------

        String language =
                normalizeLanguage(
                        request.getLanguage()
                );

        // -----------------------------------------------------
        // CREATE SUBMISSION
        // -----------------------------------------------------

        ContestSubmission submission =
                ContestSubmission.builder()
                        .contest(contest)
                        .user(user)
                        .participant(participant)
                        .problem(problem)
                        .sourceCode(request.getSourceCode())
                        .language(language)
                        .status(SubmissionStatus.PENDING)
                        .executionTime(0L)
                        .memoryUsed(0L)
                        .totalTestCases(0)
                        .passedTestCases(0)
                        .failedTestCases(0)
                        .pointsAwarded(0)
                        .errorMessage(null)
                        .submittedAt(LocalDateTime.now())
                        .build();

        submission =
                contestSubmissionRepository.save(
                        submission
                );

        // -----------------------------------------------------
        // EXECUTE CONTEST SUBMISSION
        // -----------------------------------------------------

        submission =
                codeExecutionService
                        .executeContestSubmission(
                                submission
                        );

        // -----------------------------------------------------
        // POINTS
        // -----------------------------------------------------

        if (submission.getStatus()
                == SubmissionStatus.ACCEPTED) {

            int points =
                    calculatePoints(
                            contestProblem,
                            participant,
                            problem
                    );

            submission.setPointsAwarded(points);

            contestSubmissionRepository.save(
                    submission
            );
        }

        return mapToResponse(submission);
    }

    // =========================================================
    // GET ONE
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public ContestSubmissionResponse getSubmissionById(
            Long submissionId
    ) {

        if (submissionId == null) {

            throw new IllegalArgumentException(
                    "Submission ID is required."
            );
        }

        User user =
                getAuthenticatedUser();

        ContestSubmission submission =
                contestSubmissionRepository
                        .findByIdAndUserId(
                                submissionId,
                                user.getId()
                        )
                        .orElseThrow(
                                () -> new ResourceNotFoundException(
                                        "Contest submission not found."
                                )
                        );

        return mapToResponse(submission);
    }

    // =========================================================
    // MY CONTEST SUBMISSIONS
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<ContestSubmissionHistoryResponse>
    getMyContestSubmissions(
            Long contestId
    ) {

        if (contestId == null) {

            throw new IllegalArgumentException(
                    "Contest ID is required."
            );
        }

        User user =
                getAuthenticatedUser();

        return contestSubmissionRepository
                .findByContestIdAndUserIdOrderBySubmittedAtDesc(
                        contestId,
                        user.getId()
                )
                .stream()
                .map(this::mapToHistoryResponse)
                .toList();
    }

    // =========================================================
    // MY PROBLEM SUBMISSIONS
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<ContestSubmissionHistoryResponse>
    getMyProblemSubmissions(
            Long contestId,
            Long problemId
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

        User user =
                getAuthenticatedUser();

        return contestSubmissionRepository
                .findByContestIdAndUserIdAndProblemIdOrderBySubmittedAtDesc(
                        contestId,
                        user.getId(),
                        problemId
                )
                .stream()
                .map(this::mapToHistoryResponse)
                .toList();
    }

    // =========================================================
    // VALIDATE REQUEST
    // =========================================================

    private void validateRequest(
            ContestSubmissionRequest request
    ) {

        if (request == null) {

            throw new IllegalArgumentException(
                    "Contest submission request is required."
            );
        }

        if (request.getContestId() == null) {

            throw new IllegalArgumentException(
                    "Contest ID is required."
            );
        }

        if (request.getProblemId() == null) {

            throw new IllegalArgumentException(
                    "Problem ID is required."
            );
        }

        if (request.getSourceCode() == null
                || request.getSourceCode().isBlank()) {

            throw new IllegalArgumentException(
                    "Source code is required."
            );
        }

        if (request.getLanguage() == null
                || request.getLanguage().isBlank()) {

            throw new IllegalArgumentException(
                    "Programming language is required."
            );
        }
    }

    // =========================================================
    // FIND CONTEST PROBLEM
    // =========================================================

    private ContestProblem findContestProblem(
            Contest contest,
            Problem problem
    ) {

        if (contest.getProblems() == null
                || contest.getProblems().isEmpty()) {

            throw new IllegalStateException(
                    "This contest has no problems."
            );
        }

        return contest.getProblems()
                .stream()
                .filter(
                        cp ->
                                cp.getProblem() != null
                                        && cp.getProblem()
                                        .getId()
                                        .equals(problem.getId())
                )
                .findFirst()
                .orElseThrow(
                        () -> new IllegalArgumentException(
                                "This problem does not belong to the selected contest."
                        )
                );
    }

    // =========================================================
    // CONTEST STATUS
    // =========================================================

    private ContestStatus getContestStatus(
            Contest contest
    ) {

        if (contest == null) {

            return ContestStatus.UPCOMING;
        }

        LocalDateTime now =
                LocalDateTime.now();

        if (contest.getStartTime() == null
                || contest.getEndTime() == null) {

            return ContestStatus.UPCOMING;
        }

        if (!now.isBefore(contest.getStartTime())
                && now.isBefore(contest.getEndTime())) {

            return ContestStatus.LIVE;
        }

        if (now.isBefore(contest.getStartTime())) {

            return ContestStatus.UPCOMING;
        }

        return ContestStatus.COMPLETED;
    }

    // =========================================================
    // NORMALIZE LANGUAGE
    // =========================================================

    private String normalizeLanguage(
            String language
    ) {

        String value =
                language.trim().toLowerCase();

        return switch (value) {

            case "java" ->
                    "java";

            case "python",
                 "python3" ->
                    "python";

            case "cpp",
                 "c++" ->
                    "cpp";

            case "javascript",
                 "js",
                 "node",
                 "nodejs" ->
                    "javascript";

            default ->
                    throw new IllegalArgumentException(
                            "Unsupported programming language: "
                                    + language
                    );
        };
    }

    // =========================================================
    // CALCULATE POINTS
    // =========================================================

    private int calculatePoints(
            ContestProblem contestProblem,
            ContestParticipant participant,
            Problem problem
    ) {

        if (contestProblem == null) {
            return 0;
        }

        Integer points =
                contestProblem.getPoints();

        if (points == null || points <= 0) {
            return 0;
        }

        return points;
    }

    // =========================================================
    // CURRENT USER
    // =========================================================

    private User getAuthenticatedUser() {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getName() == null
                || authentication.getName().isBlank()) {

            throw new SecurityException(
                    "User is not authenticated."
            );
        }

        String identity =
                authentication.getName();

        return userRepository
                .findByUsername(identity)
                .orElseGet(
                        () ->
                                userRepository
                                        .findByEmail(identity)
                                        .orElseThrow(
                                                () -> new ResourceNotFoundException(
                                                        "Current user not found."
                                                )
                                        )
                );
    }

    // =========================================================
    // RESPONSE
    // =========================================================

    private ContestSubmissionResponse mapToResponse(
            ContestSubmission submission
    ) {

        return ContestSubmissionResponse.builder()
                .id(submission.getId())
                .contestId(
                        submission.getContest().getId()
                )
                .problemId(
                        submission.getProblem().getId()
                )
                .problemTitle(
                        submission.getProblem().getTitle()
                )
                .language(
                        submission.getLanguage()
                )
                .status(
                        submission.getStatus()
                )
                .executionTime(
                        submission.getExecutionTime()
                )
                .memoryUsed(
                        submission.getMemoryUsed()
                )
                .totalTestCases(
                        submission.getTotalTestCases()
                )
                .passedTestCases(
                        submission.getPassedTestCases()
                )
                .failedTestCases(
                        submission.getFailedTestCases()
                )
                .pointsAwarded(
                        submission.getPointsAwarded()
                )
                .errorMessage(
                        submission.getErrorMessage()
                )
                .submittedAt(
                        submission.getSubmittedAt()
                )
                .sourceCode(
                        submission.getSourceCode()
                )
                .build();
    }

    // =========================================================
    // HISTORY RESPONSE
    // =========================================================

    private ContestSubmissionHistoryResponse
    mapToHistoryResponse(
            ContestSubmission submission
    ) {

        return ContestSubmissionHistoryResponse.builder()
                .id(submission.getId())
                .contestId(
                        submission.getContest().getId()
                )
                .problemId(
                        submission.getProblem().getId()
                )
                .problemTitle(
                        submission.getProblem().getTitle()
                )
                .language(
                        submission.getLanguage()
                )
                .status(
                        submission.getStatus()
                )
                .pointsAwarded(
                        submission.getPointsAwarded()
                )
                .executionTime(
                        submission.getExecutionTime()
                )
                .passedTestCases(
                        submission.getPassedTestCases()
                )
                .totalTestCases(
                        submission.getTotalTestCases()
                )
                .submittedAt(
                        submission.getSubmittedAt()
                )
                .build();
    }
}