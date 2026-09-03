package com.codingchallenge.service.impl;

import com.codingchallenge.dto.response.LeaderboardResponse;
import com.codingchallenge.entity.LeaderboardEntry;
import com.codingchallenge.entity.Problem;
import com.codingchallenge.entity.Submission;
import com.codingchallenge.entity.User;
import com.codingchallenge.enums.Difficulty;
import com.codingchallenge.enums.SubmissionStatus;
import com.codingchallenge.exception.ResourceNotFoundException;
import com.codingchallenge.repository.LeaderboardEntryRepository;
import com.codingchallenge.repository.SubmissionRepository;
import com.codingchallenge.repository.UserRepository;
import com.codingchallenge.service.LeaderboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.WeekFields;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional
public class LeaderboardServiceImpl
        implements LeaderboardService {

    // =========================================================
    // CONSTANTS
    // =========================================================

    private static final String GLOBAL =
            "GLOBAL";

    private static final String WEEKLY =
            "WEEKLY";

    private static final String ALL =
            "all";


    private final LeaderboardEntryRepository leaderboardRepository;

    private final SubmissionRepository submissionRepository;

    private final UserRepository userRepository;


    // =========================================================
    // UPDATE LEADERBOARD
    // =========================================================

    @Override
    public void updateLeaderboard(
            Submission submission
    ) {

        if (
                submission == null ||
                        submission.getUser() == null ||
                        submission.getProblem() == null
        ) {

            return;
        }


        if (
                submission.getStatus() !=
                        SubmissionStatus.ACCEPTED
        ) {

            return;
        }


        User user =
                submission.getUser();


        String language =
                normalizeLanguage(
                        submission.getLanguage()
                );


        // -----------------------------------------------------
        // GLOBAL ALL-LANGUAGE ENTRY
        // -----------------------------------------------------

        updateEntry(
                user,
                GLOBAL,
                ALL
        );


        // -----------------------------------------------------
        // WEEKLY ALL-LANGUAGE ENTRY
        // -----------------------------------------------------

        updateEntry(
                user,
                WEEKLY,
                ALL
        );


        // -----------------------------------------------------
        // LANGUAGE-SPECIFIC ENTRY
        // -----------------------------------------------------

        updateEntry(
                user,
                GLOBAL,
                language
        );
    }


    // =========================================================
    // UPDATE ONE LEADERBOARD ENTRY
    // =========================================================

    private void updateEntry(
            User user,
            String periodType,
            String language
    ) {

        String normalizedPeriod =
                normalizePeriodType(
                        periodType
                );


        String normalizedLanguage =
                normalizeLanguage(
                        language
                );


        LeaderboardEntry entry =
                leaderboardRepository
                        .findByUserIdAndPeriodTypeAndLanguage(
                                user.getId(),
                                normalizedPeriod,
                                normalizedLanguage
                        )
                        .orElseGet(
                                () ->
                                        LeaderboardEntry
                                                .builder()
                                                .user(user)
                                                .periodType(
                                                        normalizedPeriod
                                                )
                                                .language(
                                                        normalizedLanguage
                                                )
                                                .problemsSolved(0)
                                                .totalSubmissions(0)
                                                .acceptedSubmissions(0)
                                                .acceptanceRate(0.0)
                                                .weightedScore(0.0)
                                                .fastestAcceptedTime(null)
                                                .updatedAt(
                                                        LocalDateTime.now()
                                                )
                                                .build()
                        );


        // -----------------------------------------------------
        // GET SUBMISSIONS IN SCOPE
        // -----------------------------------------------------

        List<Submission> submissions;


        if (
                WEEKLY.equals(
                        normalizedPeriod
                )
        ) {

            LocalDateTime weekStart =
                    LocalDateTime.now()
                            .minusDays(6)
                            .withHour(0)
                            .withMinute(0)
                            .withSecond(0)
                            .withNano(0);


            submissions =
                    submissionRepository
                            .findByUserIdAndSubmittedAtAfter(
                                    user.getId(),
                                    weekStart
                            );

        } else {

            submissions =
                    submissionRepository
                            .findByUserId(
                                    user.getId()
                            );

        }


        if (
                submissions == null
        ) {

            submissions =
                    new ArrayList<>();

        }


        // -----------------------------------------------------
        // FILTER BY LANGUAGE
        // -----------------------------------------------------

        if (
                !ALL.equals(
                        normalizedLanguage
                )
        ) {

            submissions =
                    submissions.stream()
                            .filter(
                                    s ->
                                            normalizedLanguage
                                                    .equals(
                                                            normalizeLanguage(
                                                                    s.getLanguage()
                                                            )
                                                    )
                            )
                            .toList();

        }


        // -----------------------------------------------------
        // TOTAL SUBMISSIONS
        // -----------------------------------------------------

        int totalSubmissions =
                submissions.size();


        // -----------------------------------------------------
        // ACCEPTED SUBMISSIONS
        // -----------------------------------------------------

        List<Submission> acceptedSubmissions =
                submissions.stream()
                        .filter(
                                s ->
                                        s.getStatus() ==
                                                SubmissionStatus.ACCEPTED
                        )
                        .filter(
                                s ->
                                        s.getProblem() !=
                                                null &&
                                                s.getProblem().getId() !=
                                                        null
                        )
                        .toList();


        int acceptedCount =
                acceptedSubmissions.size();


        // -----------------------------------------------------
        // UNIQUE SOLVED PROBLEMS
        // -----------------------------------------------------

        Map<Long, Problem> solvedProblems =
                new LinkedHashMap<>();


        for (
                Submission accepted :
                acceptedSubmissions
        ) {

            Long problemId =
                    accepted
                            .getProblem()
                            .getId();


            if (
                    problemId == null
            ) {

                continue;

            }


            solvedProblems.putIfAbsent(
                    problemId,
                    accepted.getProblem()
            );

        }


        int solvedProblemsCount =
                solvedProblems.size();


        // -----------------------------------------------------
        // WEIGHTED SCORE
        //
        // Important:
        // Each solved problem contributes its difficulty score
        // only once.
        // -----------------------------------------------------

        double weightedScore =
                solvedProblems.values()
                        .stream()
                        .mapToDouble(
                                this::calculateDifficultyScore
                        )
                        .sum();


        // -----------------------------------------------------
        // ACCEPTANCE RATE
        // -----------------------------------------------------

        double acceptanceRate =
                totalSubmissions == 0
                        ? 0.0
                        : (
                        acceptedCount *
                                100.0 /
                                totalSubmissions
                );


        // -----------------------------------------------------
        // FASTEST ACCEPTED EXECUTION TIME
        // -----------------------------------------------------

        Long fastestAcceptedTime =
                acceptedSubmissions
                        .stream()
                        .map(
                                Submission::getExecutionTime
                        )
                        .filter(
                                time ->
                                        time != null &&
                                                time >= 0
                        )
                        .min(
                                Long::compareTo
                        )
                        .orElse(null);


        // -----------------------------------------------------
        // UPDATE ENTITY
        // -----------------------------------------------------

        entry.setProblemsSolved(
                solvedProblemsCount
        );


        entry.setTotalSubmissions(
                totalSubmissions
        );


        entry.setAcceptedSubmissions(
                acceptedCount
        );


        entry.setAcceptanceRate(
                roundTwoDecimals(
                        acceptanceRate
                )
        );


        entry.setWeightedScore(
                weightedScore
        );


        entry.setFastestAcceptedTime(
                fastestAcceptedTime
        );


        entry.setUpdatedAt(
                LocalDateTime.now()
        );


        leaderboardRepository.save(
                entry
        );
    }


    // =========================================================
    // GLOBAL
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<LeaderboardResponse>
    getGlobalLeaderboard() {

        List<LeaderboardEntry> entries =
                leaderboardRepository
                        .findByPeriodTypeAndLanguage(
                                GLOBAL,
                                ALL
                        );


        return buildLeaderboard(
                entries
        );
    }


    // =========================================================
    // WEEKLY
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<LeaderboardResponse>
    getWeeklyLeaderboard() {

        List<LeaderboardEntry> entries =
                leaderboardRepository
                        .findByPeriodTypeAndLanguage(
                                WEEKLY,
                                ALL
                        );


        return buildLeaderboard(
                entries
        );
    }


    // =========================================================
    // LANGUAGE
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<LeaderboardResponse>
    getLanguageLeaderboard(
            String language
    ) {

        if (
                language == null ||
                        language.isBlank()
        ) {

            return getGlobalLeaderboard();

        }


        String normalizedLanguage =
                normalizeLanguage(
                        language
                );


        if (
                ALL.equals(
                        normalizedLanguage
                )
        ) {

            return getGlobalLeaderboard();

        }


        List<LeaderboardEntry> entries =
                leaderboardRepository
                        .findByPeriodTypeAndLanguage(
                                GLOBAL,
                                normalizedLanguage
                        );


        return buildLeaderboard(
                entries
        );
    }


    // =========================================================
    // CURRENT USER GLOBAL RANK
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public LeaderboardResponse
    getCurrentUserGlobalRank() {

        User currentUser =
                getAuthenticatedUser();


        List<LeaderboardResponse> leaderboard =
                getGlobalLeaderboard();


        return leaderboard.stream()
                .filter(
                        entry ->
                                entry.getUserId() != null &&
                                        entry.getUserId()
                                                .equals(
                                                        currentUser.getId()
                                                )
                )
                .findFirst()
                .orElseGet(
                        () ->
                                LeaderboardResponse
                                        .builder()
                                        .rank(
                                                0
                                        )
                                        .userId(
                                                currentUser.getId()
                                        )
                                        .username(
                                                currentUser.getUsername()
                                        )
                                        .problemsSolved(
                                                0
                                        )
                                        .totalScore(
                                                0
                                        )
                                        .acceptanceRate(
                                                0.0
                                        )
                                        .fastestExecutionTime(
                                                null
                                        )
                                        .language(
                                                ALL
                                        )
                                        .week(
                                                null
                                        )
                                        .build()
                );
    }


    // =========================================================
    // BUILD LEADERBOARD
    // =========================================================

    private List<LeaderboardResponse>
    buildLeaderboard(
            List<LeaderboardEntry> entries
    ) {

        if (
                entries == null ||
                        entries.isEmpty()
        ) {

            return new ArrayList<>();

        }


        // -----------------------------------------------------
        // Remove accidental duplicate user entries
        //
        // This is defensive. The database unique constraint
        // should already prevent duplicates.
        // -----------------------------------------------------

        Map<Long, LeaderboardEntry> uniqueUsers =
                new LinkedHashMap<>();


        for (
                LeaderboardEntry entry :
                entries
        ) {

            if (
                    entry == null ||
                            entry.getUser() == null ||
                            entry.getUser().getId() == null
            ) {

                continue;

            }


            Long userId =
                    entry.getUser().getId();


            LeaderboardEntry existing =
                    uniqueUsers.get(
                            userId
                    );


            if (
                    existing == null
            ) {

                uniqueUsers.put(
                        userId,
                        entry
                );

            } else {

                // Keep the better score if duplicate
                if (
                        compareEntries(
                                entry,
                                existing
                        ) < 0
                ) {

                    uniqueUsers.put(
                            userId,
                            entry
                    );

                }

            }

        }


        List<LeaderboardEntry> sorted =
                new ArrayList<>(
                        uniqueUsers.values()
                );


        // -----------------------------------------------------
        // SORT
        //
        // 1. Weighted score DESC
        // 2. Problems solved DESC
        // 3. Acceptance rate DESC
        // 4. Fastest time ASC
        // 5. Username ASC
        // -----------------------------------------------------

        sorted.sort(
                Comparator
                        .comparing(
                                this::safeScore,
                                Comparator.reverseOrder()
                        )
                        .thenComparing(
                                this::safeProblems,
                                Comparator.reverseOrder()
                        )
                        .thenComparing(
                                this::safeAcceptance,
                                Comparator.reverseOrder()
                        )
                        .thenComparing(
                                this::safeFastest
                        )
                        .thenComparing(
                                entry ->
                                        entry.getUser()
                                                .getUsername() == null
                                                ? ""
                                                : entry.getUser()
                                                .getUsername()
                                                .toLowerCase()
                        )
        );


        List<LeaderboardResponse> result =
                new ArrayList<>();


        int rank =
                1;


        for (
                LeaderboardEntry entry :
                sorted
        ) {

            result.add(
                    mapToResponse(
                            entry,
                            rank
                    )
            );


            rank++;

        }


        return result;
    }


    // =========================================================
    // COMPARE DUPLICATE ENTRIES
    // =========================================================

    private int compareEntries(
            LeaderboardEntry first,
            LeaderboardEntry second
    ) {

        int scoreComparison =
                Double.compare(
                        safeScore(second),
                        safeScore(first)
                );


        if (
                scoreComparison !=
                        0
        ) {

            return scoreComparison;

        }


        int solvedComparison =
                Integer.compare(
                        safeProblems(second),
                        safeProblems(first)
                );


        if (
                solvedComparison !=
                        0
        ) {

            return solvedComparison;

        }


        return Double.compare(
                safeAcceptance(second),
                safeAcceptance(first)
        );
    }


    // =========================================================
    // MAP RESPONSE
    // =========================================================

    private LeaderboardResponse
    mapToResponse(
            LeaderboardEntry entry,
            int rank
    ) {

        String language =
                normalizeLanguage(
                        entry.getLanguage()
                );


        String week =
                WEEKLY.equals(
                        normalizePeriodType(
                                entry.getPeriodType()
                        )
                )
                        ? getCurrentWeek()
                        : null;


        return LeaderboardResponse
                .builder()

                .rank(
                        rank
                )

                .userId(
                        entry.getUser() == null
                                ? null
                                : entry.getUser()
                                .getId()
                )

                .username(
                        entry.getUser() == null
                                ? null
                                : entry.getUser()
                                .getUsername()
                )

                .problemsSolved(
                        safeProblems(
                                entry
                        )
                )

                .totalScore(
                        (int) Math.round(
                                safeScore(
                                        entry
                                )
                        )
                )

                .acceptanceRate(
                        safeAcceptance(
                                entry
                        )
                )

                .fastestExecutionTime(
                        entry.getFastestAcceptedTime()
                )

                .language(
                        language
                )

                .week(
                        week
                )

                .build();
    }


    // =========================================================
    // DIFFICULTY SCORE
    // =========================================================

    private int calculateDifficultyScore(
            Problem problem
    ) {

        if (
                problem == null ||
                        problem.getDifficulty() == null
        ) {

            return 0;

        }


        Difficulty difficulty =
                problem.getDifficulty();


        return switch (
                difficulty
                ) {

            case EASY ->
                    10;

            case MEDIUM ->
                    20;

            case HARD ->
                    30;

        };

    }


    // =========================================================
    // SAFE PROBLEMS
    // =========================================================

    private int safeProblems(
            LeaderboardEntry entry
    ) {

        return entry == null ||
                entry.getProblemsSolved() == null
                ? 0
                : entry.getProblemsSolved();

    }


    // =========================================================
    // SAFE SCORE
    // =========================================================

    private double safeScore(
            LeaderboardEntry entry
    ) {

        return entry == null ||
                entry.getWeightedScore() == null
                ? 0.0
                : entry.getWeightedScore();

    }


    // =========================================================
    // SAFE ACCEPTANCE
    // =========================================================

    private double safeAcceptance(
            LeaderboardEntry entry
    ) {

        return entry == null ||
                entry.getAcceptanceRate() == null
                ? 0.0
                : entry.getAcceptanceRate();

    }


    // =========================================================
    // SAFE FASTEST
    // =========================================================

    private long safeFastest(
            LeaderboardEntry entry
    ) {

        if (
                entry == null ||
                        entry.getFastestAcceptedTime() == null
        ) {

            return Long.MAX_VALUE;

        }


        return entry.getFastestAcceptedTime();
    }


    // =========================================================
    // LANGUAGE NORMALIZATION
    // =========================================================

    private String normalizeLanguage(
            String language
    ) {

        if (
                language == null ||
                        language.isBlank()
        ) {

            return ALL;

        }


        String value =
                language
                        .trim()
                        .toLowerCase();


        return switch (
                value
                ) {

            case "java" ->
                    "java";

            case "python",
                 "python3",
                 "py" ->
                    "python";

            case "c++",
                 "cpp" ->
                    "cpp";

            case "javascript",
                 "js",
                 "node",
                 "nodejs" ->
                    "javascript";

            case "all" ->
                    ALL;

            default ->
                    value;

        };
    }


    // =========================================================
    // PERIOD NORMALIZATION
    // =========================================================

    private String normalizePeriodType(
            String periodType
    ) {

        if (
                periodType == null ||
                        periodType.isBlank()
        ) {

            return GLOBAL;

        }


        return periodType
                .trim()
                .toUpperCase();

    }


    // =========================================================
    // ROUND TWO DECIMALS
    // =========================================================

    private double roundTwoDecimals(
            double value
    ) {

        return Math.round(
                value * 100.0
        ) / 100.0;

    }


    // =========================================================
    // CURRENT WEEK
    // =========================================================

    private String getCurrentWeek() {

        LocalDate today =
                LocalDate.now();


        WeekFields fields =
                WeekFields.ISO;


        int week =
                today.get(
                        fields.weekOfWeekBasedYear()
                );


        int year =
                today.get(
                        fields.weekBasedYear()
                );


        return String.format(
                "%d-W%02d",
                year,
                week
        );
    }


    // =========================================================
    // CURRENT USER
    // =========================================================

    private User getAuthenticatedUser() {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();


        if (
                authentication == null ||
                        !authentication.isAuthenticated() ||
                        authentication.getName() == null ||
                        authentication.getName().isBlank()
        ) {

            throw new SecurityException(
                    "User is not authenticated."
            );

        }


        String identity =
                authentication.getName();


        return userRepository
                .findByUsername(
                        identity
                )
                .orElseGet(
                        () ->
                                userRepository
                                        .findByEmail(
                                                identity
                                        )
                                        .orElseThrow(
                                                () ->
                                                        new ResourceNotFoundException(
                                                                "Current user not found."
                                                        )
                                        )
                );
    }
}