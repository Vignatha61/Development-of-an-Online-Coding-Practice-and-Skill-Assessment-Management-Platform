package com.codingchallenge.service.impl;

import com.codingchallenge.dto.request.SubmissionRequest;
import com.codingchallenge.dto.response.RunSampleResponse;
import com.codingchallenge.dto.response.SubmissionResponse;
import com.codingchallenge.entity.Problem;
import com.codingchallenge.entity.Submission;
import com.codingchallenge.entity.User;
import com.codingchallenge.enums.SubmissionStatus;
import com.codingchallenge.exception.RateLimitExceededException;
import com.codingchallenge.exception.ResourceNotFoundException;
import com.codingchallenge.repository.ProblemRepository;
import com.codingchallenge.repository.SubmissionRepository;
import com.codingchallenge.repository.UserRepository;
import com.codingchallenge.service.CodeExecutionService;
import com.codingchallenge.service.LeaderboardService;
import com.codingchallenge.service.SubmissionService;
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
public class SubmissionServiceImpl
        implements SubmissionService {

    // =========================================================
    // CONFIGURATION
    // =========================================================

    private static final int MAX_SUBMISSIONS_PER_MINUTE = 5;

    /*
     * XP awarded after a successful ACCEPTED submission.
     *
     * A new user starts with 200 XP.
     * The awarded XP is added to the user's existing XP.
     *
     * Example:
     *
     * Initial XP = 200
     * Accepted submission = +50
     * New XP = 250
     */
    private static final int ACCEPTED_SUBMISSION_XP = 50;

    // =========================================================
    // DEPENDENCIES
    // =========================================================

    private final SubmissionRepository submissionRepository;

    private final UserRepository userRepository;

    private final ProblemRepository problemRepository;

    private final CodeExecutionService codeExecutionService;

    private final LeaderboardService leaderboardService;

    // =========================================================
    // CREATE SUBMISSION
    // =========================================================

    @Override
    public SubmissionResponse createSubmission(
            SubmissionRequest request
    ) {

        // -----------------------------------------------------
        // 1. Validate request
        // -----------------------------------------------------

        if (request == null) {

            throw new IllegalArgumentException(
                    "Submission request is required"
            );
        }

        if (request.getProblemId() == null) {

            throw new IllegalArgumentException(
                    "Problem ID is required"
            );
        }

        if (request.getSourceCode() == null
                || request.getSourceCode().isBlank()) {

            throw new IllegalArgumentException(
                    "Source code is required"
            );
        }

        if (request.getLanguage() == null
                || request.getLanguage().isBlank()) {

            throw new IllegalArgumentException(
                    "Programming language is required"
            );
        }

        // -----------------------------------------------------
        // 2. Get authenticated user
        // -----------------------------------------------------

        User user = getAuthenticatedUser();

        // -----------------------------------------------------
        // 3. Find problem
        // -----------------------------------------------------

        Problem problem =
                problemRepository.findById(
                                request.getProblemId()
                        )
                        .orElseThrow(
                                () -> new ResourceNotFoundException(
                                        "Problem not found"
                                )
                        );

        // -----------------------------------------------------
        // 4. Rate limiting
        // -----------------------------------------------------

        LocalDateTime oneMinuteAgo =
                LocalDateTime.now()
                        .minusMinutes(1);

        long recentCount =
                submissionRepository
                        .countByUserIdAndProblemIdAndSubmittedAtAfter(
                                user.getId(),
                                problem.getId(),
                                oneMinuteAgo
                        );

        if (recentCount >= MAX_SUBMISSIONS_PER_MINUTE) {

            throw new RateLimitExceededException(
                    "Maximum 5 submissions allowed per minute"
            );
        }

        // -----------------------------------------------------
        // 5. Create submission
        //
        // The source code is permanently associated with the
        // authenticated user through submission.user.
        // -----------------------------------------------------

        Submission submission =
                Submission.builder()
                        .sourceCode(
                                request.getSourceCode()
                        )
                        .language(
                                normalizeLanguage(
                                        request.getLanguage()
                                )
                        )
                        .status(
                                SubmissionStatus.PENDING
                        )
                        .executionTime(0L)
                        .memoryUsed(0L)
                        .totalTestCases(0)
                        .passedTestCases(0)
                        .failedTestCases(0)
                        .errorMessage(null)
                        .submittedAt(
                                LocalDateTime.now()
                        )
                        .user(user)
                        .problem(problem)
                        .build();

        submission =
                submissionRepository.save(
                        submission
                );

        // -----------------------------------------------------
        // 6. Execute code
        // -----------------------------------------------------

        codeExecutionService.executeSubmission(
                submission
        );

        // -----------------------------------------------------
        // 7. Reload final submission
        // -----------------------------------------------------

        submission =
                submissionRepository.findById(
                                submission.getId()
                        )
                        .orElseThrow(
                                () -> new ResourceNotFoundException(
                                        "Submission not found after execution"
                                )
                        );

        // -----------------------------------------------------
        // 8. ACCEPTED SUBMISSION
        //
        // Award XP only after the submitted solution is
        // successfully accepted.
        // -----------------------------------------------------

        if (submission.getStatus()
                == SubmissionStatus.ACCEPTED) {

            user =
                    userRepository.findById(
                                    user.getId()
                            )
                            .orElseThrow(
                                    () -> new ResourceNotFoundException(
                                            "User not found"
                                    )
                            );

            user.addXp(
                    ACCEPTED_SUBMISSION_XP
            );

            userRepository.save(
                    user
            );

            // -------------------------------------------------
            // Update leaderboard only for accepted submission.
            // -------------------------------------------------

            leaderboardService.updateLeaderboard(
                    submission
            );
        }

        // -----------------------------------------------------
        // 9. Return final submission
        //
        // mapToResponse includes sourceCode.
        //
        // Access to this response is protected by the
        // ownership checks in the GET APIs.
        // -----------------------------------------------------

        return mapToResponse(
                submission
        );
    }

    // =========================================================
    // RUN SAMPLE TEST CASES
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public RunSampleResponse runSampleTests(
            Long problemId,
            String sourceCode,
            String language
    ) {

        // -----------------------------------------------------
        // Validate problem ID
        // -----------------------------------------------------

        if (problemId == null) {

            throw new IllegalArgumentException(
                    "Problem ID is required"
            );
        }

        // -----------------------------------------------------
        // Validate source code
        // -----------------------------------------------------

        if (sourceCode == null
                || sourceCode.isBlank()) {

            throw new IllegalArgumentException(
                    "Source code is required"
            );
        }

        // -----------------------------------------------------
        // Validate language
        // -----------------------------------------------------

        if (language == null
                || language.isBlank()) {

            throw new IllegalArgumentException(
                    "Programming language is required"
            );
        }

        // -----------------------------------------------------
        // Verify problem exists
        // -----------------------------------------------------

        problemRepository.findById(problemId)
                .orElseThrow(
                        () -> new ResourceNotFoundException(
                                "Problem not found"
                        )
                );

        // -----------------------------------------------------
        // Execute visible test cases only.
        //
        // This does NOT create a submission and therefore
        // does NOT award XP.
        // -----------------------------------------------------

        return codeExecutionService.runSampleTests(
                problemId,
                sourceCode,
                normalizeLanguage(language)
        );
    }

    // =========================================================
    // GET ALL SUBMISSIONS
    // ADMIN ONLY
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<SubmissionResponse> getAllSubmissions() {

        User authenticatedUser =
                getAuthenticatedUser();

        if (!isAdmin(authenticatedUser)) {

            throw new SecurityException(
                    "Only administrators can view all submissions"
            );
        }

        return submissionRepository
                .findAll()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // =========================================================
    // GET ONE SUBMISSION
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public SubmissionResponse getSubmissionById(
            Long id
    ) {

        if (id == null) {

            throw new IllegalArgumentException(
                    "Submission ID is required"
            );
        }

        Submission submission =
                submissionRepository.findById(id)
                        .orElseThrow(
                                () -> new ResourceNotFoundException(
                                        "Submission not found"
                                )
                        );

        // -----------------------------------------------------
        // IMPORTANT PRIVACY CHECK
        //
        // User A cannot request User B's submission.
        // Admin can view any submission.
        // -----------------------------------------------------

        validateSubmissionAccess(
                submission
        );

        return mapToResponse(
                submission
        );
    }

    // =========================================================
    // GET SUBMISSIONS BY USER
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<SubmissionResponse> getSubmissionsByUser(
            Long userId
    ) {

        if (userId == null) {

            throw new IllegalArgumentException(
                    "User ID is required"
            );
        }

        User authenticatedUser =
                getAuthenticatedUser();

        // -----------------------------------------------------
        // Normal users can ONLY access their own submissions.
        // Admin can access any user's submissions.
        // -----------------------------------------------------

        if (!isAdmin(authenticatedUser)
                && !authenticatedUser.getId().equals(userId)) {

            throw new SecurityException(
                    "You are not allowed to view another user's submissions"
            );
        }

        return submissionRepository
                .findByUserId(userId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // =========================================================
    // GET SUBMISSIONS BY PROBLEM
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<SubmissionResponse> getSubmissionsByProblem(
            Long problemId
    ) {

        if (problemId == null) {

            throw new IllegalArgumentException(
                    "Problem ID is required"
            );
        }

        // -----------------------------------------------------
        // Verify problem exists.
        // -----------------------------------------------------

        problemRepository.findById(problemId)
                .orElseThrow(
                        () -> new ResourceNotFoundException(
                                "Problem not found"
                        )
                );

        User authenticatedUser =
                getAuthenticatedUser();

        // -----------------------------------------------------
        // ADMIN
        //
        // Admin can see all submissions for a problem.
        // -----------------------------------------------------

        if (isAdmin(authenticatedUser)) {

            return submissionRepository
                    .findByProblemId(problemId)
                    .stream()
                    .map(this::mapToResponse)
                    .toList();
        }

        // -----------------------------------------------------
        // NORMAL USER
        //
        // Only return submissions belonging to the currently
        // authenticated user.
        //
        // This prevents User B from seeing User A's submitted
        // source code.
        // -----------------------------------------------------

        return submissionRepository
                .findByUserIdAndProblemId(
                        authenticatedUser.getId(),
                        problemId
                )
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // =========================================================
    // GET AUTHENTICATED USER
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
                    "User is not authenticated"
            );
        }

        String email =
                authentication.getName();

        return userRepository
                .findByEmail(email)
                .orElseThrow(
                        () -> new ResourceNotFoundException(
                                "Authenticated user not found"
                        )
                );
    }

    // =========================================================
    // CHECK ADMIN
    // =========================================================

    private boolean isAdmin(
            User user
    ) {

        if (user == null) {
            return false;
        }

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        if (authentication == null) {
            return false;
        }

        return authentication
                .getAuthorities()
                .stream()
                .anyMatch(
                        authority ->
                                "ROLE_ADMIN"
                                        .equals(
                                                authority.getAuthority()
                                        )
                );
    }

    // =========================================================
    // VALIDATE SUBMISSION ACCESS
    // =========================================================

    private void validateSubmissionAccess(
            Submission submission
    ) {

        if (submission == null) {

            throw new ResourceNotFoundException(
                    "Submission not found"
            );
        }

        if (submission.getUser() == null
                || submission.getUser().getId() == null) {

            throw new SecurityException(
                    "Invalid submission ownership"
            );
        }

        User authenticatedUser =
                getAuthenticatedUser();

        // -----------------------------------------------------
        // ADMIN
        // -----------------------------------------------------

        if (isAdmin(authenticatedUser)) {
            return;
        }

        // -----------------------------------------------------
        // NORMAL USER
        // -----------------------------------------------------

        if (!authenticatedUser.getId()
                .equals(
                        submission.getUser().getId()
                )) {

            throw new SecurityException(
                    "You are not allowed to view this submission"
            );
        }
    }

    // =========================================================
    // NORMALIZE LANGUAGE
    // =========================================================

    private String normalizeLanguage(
            String language
    ) {

        if (language == null) {
            return null;
        }

        String normalized =
                language
                        .trim()
                        .toLowerCase();

        return switch (normalized) {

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
                    normalized;
        };
    }

    // =========================================================
    // ENTITY -> RESPONSE
    // =========================================================

    private SubmissionResponse mapToResponse(
            Submission submission
    ) {

        if (submission == null) {
            return null;
        }

        Long problemId = null;

        String problemTitle = null;

        if (submission.getProblem() != null) {

            problemId =
                    submission
                            .getProblem()
                            .getId();

            problemTitle =
                    submission
                            .getProblem()
                            .getTitle();
        }

        Long userId = null;

        String username = null;

        if (submission.getUser() != null) {

            userId =
                    submission
                            .getUser()
                            .getId();

            username =
                    submission
                            .getUser()
                            .getUsername();
        }

        return SubmissionResponse.builder()

                .id(
                        submission.getId()
                )

                /*
                 * The submitted source code is returned here.
                 *
                 * IMPORTANT:
                 * The controller/service access checks ensure that
                 * only the submission owner or an ADMIN can reach
                 * this mapping.
                 */
                .sourceCode(
                        submission.getSourceCode()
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

                .errorMessage(
                        submission.getErrorMessage()
                )

                .submittedAt(
                        submission.getSubmittedAt()
                )

                .problemId(
                        problemId
                )

                .problemTitle(
                        problemTitle
                )

                .userId(
                        userId
                )

                .username(
                        username
                )

                .build();
    }
}