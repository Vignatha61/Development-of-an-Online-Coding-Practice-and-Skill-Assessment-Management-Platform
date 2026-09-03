package com.codingchallenge.service.impl;

import com.codingchallenge.dto.response.ProgressResponse;
import com.codingchallenge.entity.Problem;
import com.codingchallenge.entity.Submission;
import com.codingchallenge.entity.User;
import com.codingchallenge.enums.Difficulty;
import com.codingchallenge.enums.SubmissionStatus;
import com.codingchallenge.exception.ResourceNotFoundException;
import com.codingchallenge.repository.ProblemRepository;
import com.codingchallenge.repository.SubmissionRepository;
import com.codingchallenge.repository.UserRepository;
import com.codingchallenge.service.ProgressService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProgressServiceImpl implements ProgressService {

    private final UserRepository userRepository;

    private final ProblemRepository problemRepository;

    private final SubmissionRepository submissionRepository;


    // =========================================================
    // CURRENT USER PROGRESS
    // =========================================================

    @Override
    public ProgressResponse getCurrentUserProgress() {

        // -----------------------------------------------------
        // 1. Get authenticated user
        // -----------------------------------------------------

        User user = getCurrentUser();

        Long userId = user.getId();


        // -----------------------------------------------------
        // 2. Get all problems
        // -----------------------------------------------------

        List<Problem> problems =
                problemRepository.findAll();

        if (problems == null) {
            problems = new ArrayList<>();
        }


        int totalProblems =
                problems.size();


        // -----------------------------------------------------
        // 3. Get all submissions of current user
        // -----------------------------------------------------

        List<Submission> submissions =
                submissionRepository.findByUserId(userId);

        if (submissions == null) {
            submissions = new ArrayList<>();
        }


        // -----------------------------------------------------
        // 4. Accepted submissions
        //
        // A submission is accepted when its final status is
        // ACCEPTED.
        // -----------------------------------------------------

        List<Submission> acceptedSubmissions =
                submissions.stream()
                        .filter(this::isAccepted)
                        .toList();


        // -----------------------------------------------------
        // 5. Distinct solved problems
        //
        // A problem counts as solved only once even if the user
        // has multiple ACCEPTED submissions.
        // -----------------------------------------------------

        List<Long> solvedProblemIds =
                acceptedSubmissions.stream()
                        .filter(this::hasProblem)
                        .map(submission ->
                                submission
                                        .getProblem()
                                        .getId()
                        )
                        .filter(id -> id != null)
                        .distinct()
                        .toList();


        int problemsSolved =
                solvedProblemIds.size();


        // -----------------------------------------------------
        // 6. Distinct attempted problems
        //
        // A problem counts as attempted once regardless of how
        // many submissions the user made.
        // -----------------------------------------------------

        List<Long> attemptedProblemIds =
                submissions.stream()
                        .filter(this::hasProblem)
                        .map(submission ->
                                submission
                                        .getProblem()
                                        .getId()
                        )
                        .filter(id -> id != null)
                        .distinct()
                        .toList();


        int problemsAttempted =
                attemptedProblemIds.size();


        // -----------------------------------------------------
        // 7. Remaining problems
        // -----------------------------------------------------

        int problemsRemaining =
                Math.max(
                        totalProblems - problemsSolved,
                        0
                );


        // -----------------------------------------------------
        // 8. Difficulty breakdown
        // -----------------------------------------------------

        int easySolved = 0;

        int mediumSolved = 0;

        int hardSolved = 0;


        for (Problem problem : problems) {

            if (problem == null
                    || problem.getId() == null) {

                continue;
            }


            if (!solvedProblemIds.contains(
                    problem.getId()
            )) {

                continue;
            }


            Difficulty difficulty =
                    problem.getDifficulty();


            if (difficulty == null) {
                continue;
            }


            switch (difficulty) {

                case EASY ->
                        easySolved++;

                case MEDIUM ->
                        mediumSolved++;

                case HARD ->
                        hardSolved++;
            }
        }


        // -----------------------------------------------------
        // 9. Submission statistics
        // -----------------------------------------------------

        int totalSubmissions =
                submissions.size();


        int acceptedCount =
                acceptedSubmissions.size();


        int failedSubmissions =
                Math.max(
                        totalSubmissions - acceptedCount,
                        0
                );


        // -----------------------------------------------------
        // 10. Acceptance rate
        //
        // Formula:
        //
        // accepted submissions
        // -------------------- × 100
        // total submissions
        // -----------------------------------------------------

        double acceptanceRate = 0.0;


        if (totalSubmissions > 0) {

            acceptanceRate =
                    acceptedCount * 100.0
                            / totalSubmissions;
        }


        acceptanceRate =
                roundTwoDecimals(
                        acceptanceRate
                );


        // -----------------------------------------------------
        // 11. Execution statistics
        // -----------------------------------------------------

        long totalExecutionTime =
                submissions.stream()
                        .map(Submission::getExecutionTime)
                        .filter(value ->
                                value != null
                                        && value >= 0
                        )
                        .mapToLong(Long::longValue)
                        .sum();


        // -----------------------------------------------------
        // Fastest ACCEPTED execution
        //
        // Only positive execution times are considered.
        // -----------------------------------------------------

        long fastestExecutionTime =
                acceptedSubmissions.stream()
                        .map(Submission::getExecutionTime)
                        .filter(value ->
                                value != null
                                        && value > 0
                        )
                        .mapToLong(Long::longValue)
                        .min()
                        .orElse(0L);


        // -----------------------------------------------------
        // 12. Language statistics
        // -----------------------------------------------------

        List<ProgressResponse.LanguageProgress>
                languageProgress =
                buildLanguageProgress(
                        submissions
                );


        // -----------------------------------------------------
        // 13. Recent submissions
        // -----------------------------------------------------

        List<ProgressResponse.RecentSubmission>
                recentSubmissions =
                buildRecentSubmissions(
                        submissions
                );


        // -----------------------------------------------------
        // 14. XP
        // -----------------------------------------------------

        int xp =
                user.getXp() == null
                        ? 0
                        : user.getXp();


        // -----------------------------------------------------
        // 15. Build response
        // -----------------------------------------------------

        return ProgressResponse.builder()

                // Problem statistics
                .totalProblems(
                        totalProblems
                )

                .problemsSolved(
                        problemsSolved
                )

                .problemsAttempted(
                        problemsAttempted
                )

                .problemsRemaining(
                        problemsRemaining
                )

                // Difficulty
                .easySolved(
                        easySolved
                )

                .mediumSolved(
                        mediumSolved
                )

                .hardSolved(
                        hardSolved
                )

                // Submission statistics
                .totalSubmissions(
                        totalSubmissions
                )

                .acceptedSubmissions(
                        acceptedCount
                )

                .failedSubmissions(
                        failedSubmissions
                )

                .acceptanceRate(
                        acceptanceRate
                )

                // XP
                .xp(
                        xp
                )

                // Execution
                .totalExecutionTime(
                        totalExecutionTime
                )

                .fastestExecutionTime(
                        fastestExecutionTime
                )

                // Language
                .languageProgress(
                        languageProgress
                )

                // Recent submissions
                .recentSubmissions(
                        recentSubmissions
                )

                .build();
    }


    // =========================================================
    // LANGUAGE PROGRESS
    // =========================================================

    private List<ProgressResponse.LanguageProgress>
    buildLanguageProgress(
            List<Submission> submissions
    ) {

        Map<String, List<Submission>> grouped =
                new LinkedHashMap<>();


        for (Submission submission : submissions) {

            if (submission == null) {
                continue;
            }


            String language =
                    normalizeLanguage(
                            submission.getLanguage()
                    );


            grouped
                    .computeIfAbsent(
                            language,
                            key -> new ArrayList<>()
                    )
                    .add(submission);
        }


        List<ProgressResponse.LanguageProgress>
                result =
                new ArrayList<>();


        for (Map.Entry<String, List<Submission>> entry
                : grouped.entrySet()) {

            List<Submission> languageSubmissions =
                    entry.getValue();


            int total =
                    languageSubmissions.size();


            int accepted =
                    (int) languageSubmissions.stream()
                            .filter(this::isAccepted)
                            .count();


            double rate =
                    total == 0
                            ? 0.0
                            :
                            accepted * 100.0
                                    / total;


            result.add(
                    ProgressResponse.LanguageProgress
                            .builder()

                            .language(
                                    entry.getKey()
                            )

                            .totalSubmissions(
                                    total
                            )

                            .acceptedSubmissions(
                                    accepted
                            )

                            .acceptanceRate(
                                    roundTwoDecimals(
                                            rate
                                    )
                            )

                            .build()
            );
        }


        // -----------------------------------------------------
        // Most-used language first
        // -----------------------------------------------------

        result.sort(
                Comparator.comparing(
                        ProgressResponse.LanguageProgress
                                ::getTotalSubmissions,
                        Comparator.reverseOrder()
                )
        );


        return result;
    }


    // =========================================================
    // RECENT SUBMISSIONS
    // =========================================================

    private List<ProgressResponse.RecentSubmission>
    buildRecentSubmissions(
            List<Submission> submissions
    ) {

        return submissions.stream()

                .filter(
                        submission ->
                                submission != null
                )

                .sorted(
                        Comparator.comparing(
                                Submission::getSubmittedAt,
                                Comparator.nullsLast(
                                        Comparator.reverseOrder()
                                )
                        )
                )

                .limit(10)

                .map(
                        this::mapRecentSubmission
                )

                .toList();
    }


    // =========================================================
    // MAP RECENT SUBMISSION
    // =========================================================

    private ProgressResponse.RecentSubmission
    mapRecentSubmission(
            Submission submission
    ) {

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


        String status = null;


        if (submission.getStatus() != null) {

            status =
                    submission
                            .getStatus()
                            .name();
        }


        String submittedAt = null;


        if (submission.getSubmittedAt() != null) {

            submittedAt =
                    submission
                            .getSubmittedAt()
                            .toString();
        }


        return ProgressResponse.RecentSubmission
                .builder()

                .submissionId(
                        submission.getId()
                )

                .problemId(
                        problemId
                )

                .problemTitle(
                        problemTitle
                )

                .language(
                        normalizeLanguage(
                                submission.getLanguage()
                        )
                )

                .status(
                        status
                )

                .executionTime(
                        submission.getExecutionTime()
                )

                .memoryUsed(
                        submission.getMemoryUsed()
                )

                .submittedAt(
                        submittedAt
                )

                .build();
    }


    // =========================================================
    // CHECK ACCEPTED
    // =========================================================

    private boolean isAccepted(
            Submission submission
    ) {

        return submission != null
                && submission.getStatus()
                == SubmissionStatus.ACCEPTED;
    }


    // =========================================================
    // CHECK PROBLEM
    // =========================================================

    private boolean hasProblem(
            Submission submission
    ) {

        return submission != null
                && submission.getProblem() != null
                && submission.getProblem().getId() != null;
    }


    // =========================================================
    // GET CURRENT USER
    // =========================================================

    private User getCurrentUser() {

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


        // -----------------------------------------------------
        // First try username
        // -----------------------------------------------------

        return userRepository
                .findByUsername(identity)

                // -------------------------------------------------
                // Fallback to email because your JWT may use email
                // as the authentication name.
                // -------------------------------------------------

                .orElseGet(() ->
                        userRepository
                                .findByEmail(identity)

                                .orElseThrow(() ->
                                        new ResourceNotFoundException(
                                                "Current user not found."
                                        )
                                )
                );
    }


    // =========================================================
    // LANGUAGE NORMALIZATION
    // =========================================================

    private String normalizeLanguage(
            String language
    ) {

        if (language == null
                || language.isBlank()) {

            return "unknown";
        }


        String value =
                language
                        .trim()
                        .toLowerCase();


        return switch (value) {

            case "c++",
                 "cpp" ->
                    "cpp";

            case "java" ->
                    "java";

            case "python",
                 "python3",
                 "py" ->
                    "python";

            case "javascript",
                 "js",
                 "node",
                 "nodejs" ->
                    "javascript";

            default ->
                    value;
        };
    }


    // =========================================================
    // ROUND TO TWO DECIMALS
    // =========================================================

    private double roundTwoDecimals(
            double value
    ) {

        return Math.round(
                value * 100.0
        ) / 100.0;
    }
}