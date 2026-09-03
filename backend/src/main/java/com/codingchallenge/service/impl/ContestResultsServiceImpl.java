package com.codingchallenge.service.impl;

import com.codingchallenge.dto.response.ContestResultsResponse;
import com.codingchallenge.entity.Contest;
import com.codingchallenge.entity.ContestParticipant;
import com.codingchallenge.entity.ContestProblem;
import com.codingchallenge.entity.ContestSubmission;
import com.codingchallenge.entity.User;
import com.codingchallenge.enums.ContestStatus;
import com.codingchallenge.enums.SubmissionStatus;
import com.codingchallenge.exception.ResourceNotFoundException;
import com.codingchallenge.repository.ContestParticipantRepository;
import com.codingchallenge.repository.ContestRepository;
import com.codingchallenge.repository.ContestSubmissionRepository;
import com.codingchallenge.repository.UserRepository;
import com.codingchallenge.service.ContestResultsService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ContestResultsServiceImpl
        implements ContestResultsService {

    private static final int DEFAULT_POINTS_PER_PROBLEM = 100;


    private final ContestRepository contestRepository;

    private final ContestParticipantRepository participantRepository;

    private final ContestSubmissionRepository contestSubmissionRepository;

    private final UserRepository userRepository;


    // =========================================================
    // GET CONTEST RESULTS
    // =========================================================

    @Override
    public ContestResultsResponse getContestResults(
            Long contestId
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
        // FIND CONTEST
        // -----------------------------------------------------

        Contest contest =
                contestRepository
                        .findById(
                                contestId
                        )
                        .orElseThrow(
                                () ->
                                        new ResourceNotFoundException(
                                                "Contest not found."
                                        )
                        );


        // -----------------------------------------------------
        // CONTEST MUST BE COMPLETED
        // -----------------------------------------------------

        ContestStatus contestStatus =
                getContestStatus(
                        contest
                );


        if (
                contestStatus
                        != ContestStatus.COMPLETED
        ) {

            throw new IllegalStateException(
                    "Contest results are available only after the contest has ended."
            );
        }


        // -----------------------------------------------------
        // CURRENT USER
        // -----------------------------------------------------

        User user =
                getAuthenticatedUser();


        // -----------------------------------------------------
        // FIND CURRENT USER PARTICIPATION
        // -----------------------------------------------------

        ContestParticipant currentParticipant =
                participantRepository
                        .findByContestIdAndUserId(
                                contestId,
                                user.getId()
                        )
                        .orElse(null);


        // -----------------------------------------------------
        // TOTAL PROBLEMS
        // -----------------------------------------------------

        int totalProblems =
                contest.getProblems() == null
                        ? 0
                        : contest.getProblems().size();


        // -----------------------------------------------------
        // MAX SCORE
        // -----------------------------------------------------

        int maxScore =
                calculateMaxScore(
                        contest
                );


        // -----------------------------------------------------
        // CONTEST DURATION
        // -----------------------------------------------------

        long contestDurationSeconds =
                getContestDurationSeconds(
                        contest
                );


        // =====================================================
        // USER DID NOT PARTICIPATE
        // =====================================================

        if (
                currentParticipant == null
        ) {

            return ContestResultsResponse
                    .builder()
                    .contestId(
                            contest.getId()
                    )
                    .contestTitle(
                            contest.getTitle()
                    )
                    .status(
                            ContestStatus.COMPLETED.name()
                    )
                    .totalProblems(
                            totalProblems
                    )
                    .solvedProblems(
                            0
                    )
                    .unsolvedProblems(
                            totalProblems
                    )
                    .score(
                            0
                    )
                    .maxScore(
                            maxScore
                    )
                    .timeTakenSeconds(
                            0L
                    )
                    .contestDurationSeconds(
                            contestDurationSeconds
                    )
                    .timeTaken(
                            formatDuration(
                                    0L
                            )
                    )
                    .contestDuration(
                            formatDuration(
                                    contestDurationSeconds
                            )
                    )
                    .rank(
                            null
                    )
                    .participated(
                            false
                    )
                    .build();
        }


        // =====================================================
        // CONTEST PROBLEM IDS
        // =====================================================

        Set<Long> contestProblemIds =
                getContestProblemIds(
                        contest
                );


        // =====================================================
        // GET ALL CONTEST SUBMISSIONS
        //
        // IMPORTANT:
        //
        // We use ContestSubmissionRepository.
        //
        // ContestSubmission contains:
        //
        // contest
        // user
        // participant
        // problem
        // status
        // pointsAwarded
        // submittedAt
        //
        // Your contest submission service creates these records
        // specifically for contest submissions.
        // =====================================================

        List<ContestSubmission> allSubmissions =
                contestSubmissionRepository
                        .findAll();


        // =====================================================
        // CURRENT USER'S CONTEST SUBMISSIONS
        // =====================================================

        List<ContestSubmission> mySubmissions =
                allSubmissions
                        .stream()
                        .filter(
                                submission ->
                                        belongsToContest(
                                                submission,
                                                contestId
                                        )
                        )
                        .filter(
                                submission ->
                                        belongsToUser(
                                                submission,
                                                user.getId()
                                        )
                        )
                        .filter(
                                submission ->
                                        belongsToContestProblem(
                                                submission,
                                                contestProblemIds
                                        )
                        )
                        .filter(
                                submission ->
                                        submittedDuringContest(
                                                submission,
                                                contest
                                        )
                        )
                        .toList();


        // =====================================================
        // SOLVED PROBLEMS
        // =====================================================

        Set<Long> solvedProblemIds =
                getSolvedProblemIds(
                        mySubmissions
                );


        int solvedProblems =
                solvedProblemIds.size();


        // -----------------------------------------------------
        // UNSOLVED
        // -----------------------------------------------------

        int unsolvedProblems =
                Math.max(
                        0,
                        totalProblems -
                                solvedProblems
                );


        // =====================================================
        // SCORE
        // =====================================================

        int score =
                calculateUserScore(
                        mySubmissions,
                        contest
                );


        // =====================================================
        // TIME TAKEN
        // =====================================================

        long timeTakenSeconds =
                calculateTimeTakenSeconds(
                        currentParticipant,
                        contest,
                        mySubmissions
                );


        // -----------------------------------------------------
        // ABSOLUTE SAFETY
        //
        // Time can NEVER be greater than contest duration.
        // -----------------------------------------------------

        timeTakenSeconds =
                Math.min(
                        Math.max(
                                timeTakenSeconds,
                                0L
                        ),
                        contestDurationSeconds
                );


        // =====================================================
        // CALCULATE CURRENT USER RANK
        // =====================================================

        Integer rank =
                calculateCurrentUserRank(
                        contest,
                        contestId,
                        currentParticipant,
                        allSubmissions
                );


        // =====================================================
        // RETURN RESULTS
        // =====================================================

        return ContestResultsResponse
                .builder()
                .contestId(
                        contest.getId()
                )
                .contestTitle(
                        contest.getTitle()
                )
                .status(
                        ContestStatus.COMPLETED.name()
                )
                .totalProblems(
                        totalProblems
                )
                .solvedProblems(
                        solvedProblems
                )
                .unsolvedProblems(
                        unsolvedProblems
                )
                .score(
                        score
                )
                .maxScore(
                        maxScore
                )
                .timeTakenSeconds(
                        timeTakenSeconds
                )
                .contestDurationSeconds(
                        contestDurationSeconds
                )
                .timeTaken(
                        formatDuration(
                                timeTakenSeconds
                        )
                )
                .contestDuration(
                        formatDuration(
                                contestDurationSeconds
                        )
                )
                .rank(
                        rank
                )
                .participated(
                        true
                )
                .build();
    }


    // =========================================================
    // GET CONTEST PROBLEM IDS
    // =========================================================

    private Set<Long> getContestProblemIds(
            Contest contest
    ) {

        Set<Long> problemIds =
                new HashSet<>();


        if (
                contest == null
                        || contest.getProblems() == null
        ) {

            return problemIds;
        }


        for (
                ContestProblem contestProblem :
                contest.getProblems()
        ) {

            if (
                    contestProblem == null
            ) {
                continue;
            }


            if (
                    contestProblem.getProblem() == null
            ) {
                continue;
            }


            if (
                    contestProblem
                            .getProblem()
                            .getId() == null
            ) {
                continue;
            }


            problemIds.add(
                    contestProblem
                            .getProblem()
                            .getId()
            );
        }


        return problemIds;
    }


    // =========================================================
    // CHECK CONTEST
    // =========================================================

    private boolean belongsToContest(
            ContestSubmission submission,
            Long contestId
    ) {

        if (
                submission == null
                        || contestId == null
                        || submission.getContest() == null
                        || submission.getContest().getId() == null
        ) {

            return false;
        }


        return contestId.equals(
                submission
                        .getContest()
                        .getId()
        );
    }


    // =========================================================
    // CHECK USER
    // =========================================================

    private boolean belongsToUser(
            ContestSubmission submission,
            Long userId
    ) {

        if (
                submission == null
                        || userId == null
                        || submission.getUser() == null
                        || submission.getUser().getId() == null
        ) {

            return false;
        }


        return userId.equals(
                submission
                        .getUser()
                        .getId()
        );
    }


    // =========================================================
    // CHECK CONTEST PROBLEM
    // =========================================================

    private boolean belongsToContestProblem(
            ContestSubmission submission,
            Set<Long> contestProblemIds
    ) {

        if (
                submission == null
                        || submission.getProblem() == null
                        || submission.getProblem().getId() == null
                        || contestProblemIds == null
        ) {

            return false;
        }


        return contestProblemIds.contains(
                submission
                        .getProblem()
                        .getId()
        );
    }


    // =========================================================
    // CHECK SUBMISSION TIME
    // =========================================================

    private boolean submittedDuringContest(
            ContestSubmission submission,
            Contest contest
    ) {

        if (
                submission == null
                        || contest == null
                        || submission.getSubmittedAt() == null
        ) {

            return false;
        }


        LocalDateTime submittedAt =
                submission.getSubmittedAt();


        if (
                contest.getStartTime() != null
                        && submittedAt.isBefore(
                        contest.getStartTime()
                )
        ) {

            return false;
        }


        if (
                contest.getEndTime() != null
                        && submittedAt.isAfter(
                        contest.getEndTime()
                )
        ) {

            return false;
        }


        return true;
    }


    // =========================================================
    // SOLVED PROBLEMS
    // =========================================================

    private Set<Long> getSolvedProblemIds(
            List<ContestSubmission> submissions
    ) {

        Set<Long> solvedProblemIds =
                new HashSet<>();


        if (
                submissions == null
        ) {

            return solvedProblemIds;
        }


        for (
                ContestSubmission submission :
                submissions
        ) {

            if (
                    submission == null
            ) {
                continue;
            }


            if (
                    submission.getStatus()
                            != SubmissionStatus.ACCEPTED
            ) {

                continue;
            }


            if (
                    submission.getProblem() == null
                            || submission
                            .getProblem()
                            .getId() == null
            ) {

                continue;
            }


            solvedProblemIds.add(
                    submission
                            .getProblem()
                            .getId()
            );
        }


        return solvedProblemIds;
    }


    // =========================================================
    // USER SCORE
    // =========================================================

    private int calculateUserScore(
            List<ContestSubmission> submissions,
            Contest contest
    ) {

        if (
                submissions == null
                        || submissions.isEmpty()
        ) {

            return 0;
        }


        /*
         * One problem can have many submissions.
         *
         * Example:
         *
         * Problem 1
         *   WRONG
         *   WRONG
         *   ACCEPTED
         *
         * Only the accepted submission contributes points.
         *
         * The problem is also counted only once.
         */

        Map<Long, Integer> pointsByProblem =
                new HashMap<>();


        for (
                ContestSubmission submission :
                submissions
        ) {

            if (
                    submission == null
            ) {
                continue;
            }


            if (
                    submission.getStatus()
                            != SubmissionStatus.ACCEPTED
            ) {

                continue;
            }


            if (
                    submission.getProblem() == null
                            || submission
                            .getProblem()
                            .getId() == null
            ) {

                continue;
            }


            Long problemId =
                    submission
                            .getProblem()
                            .getId();


            Integer points =
                    submission.getPointsAwarded();


            /*
             * Normally pointsAwarded is already populated by
             * ContestSubmissionServiceImpl.
             *
             * If an older accepted submission has 0/null points,
             * recover the points from ContestProblem.
             */

            if (
                    points == null
                            || points <= 0
            ) {

                points =
                        getProblemPoints(
                                contest,
                                problemId
                        );
            }


            if (
                    points == null
                            || points <= 0
            ) {

                points =
                        DEFAULT_POINTS_PER_PROBLEM;
            }


            Integer existingPoints =
                    pointsByProblem.get(
                            problemId
                    );


            if (
                    existingPoints == null
                            || points > existingPoints
            ) {

                pointsByProblem.put(
                        problemId,
                        points
                );
            }
        }


        return pointsByProblem
                .values()
                .stream()
                .mapToInt(
                        Integer::intValue
                )
                .sum();
    }


    // =========================================================
    // GET PROBLEM POINTS
    // =========================================================

    private Integer getProblemPoints(
            Contest contest,
            Long problemId
    ) {

        if (
                contest == null
                        || contest.getProblems() == null
                        || problemId == null
        ) {

            return DEFAULT_POINTS_PER_PROBLEM;
        }


        for (
                ContestProblem contestProblem :
                contest.getProblems()
        ) {

            if (
                    contestProblem == null
                            || contestProblem.getProblem() == null
                            || contestProblem
                            .getProblem()
                            .getId() == null
            ) {

                continue;
            }


            if (
                    problemId.equals(
                            contestProblem
                                    .getProblem()
                                    .getId()
                    )
            ) {

                Integer points =
                        contestProblem.getPoints();


                if (
                        points != null
                                && points > 0
                ) {

                    return points;
                }


                return DEFAULT_POINTS_PER_PROBLEM;
            }
        }


        return DEFAULT_POINTS_PER_PROBLEM;
    }


    // =========================================================
    // MAX SCORE
    // =========================================================

    private int calculateMaxScore(
            Contest contest
    ) {

        if (
                contest == null
                        || contest.getProblems() == null
        ) {

            return 0;
        }


        int maxScore =
                0;


        for (
                ContestProblem contestProblem :
                contest.getProblems()
        ) {

            if (
                    contestProblem == null
            ) {

                continue;
            }


            Integer points =
                    contestProblem.getPoints();


            if (
                    points != null
                            && points > 0
            ) {

                maxScore += points;

            } else {

                maxScore +=
                        DEFAULT_POINTS_PER_PROBLEM;
            }
        }


        return maxScore;
    }


    // =========================================================
    // CALCULATE TIME TAKEN
    // =========================================================

    private long calculateTimeTakenSeconds(
            ContestParticipant participant,
            Contest contest,
            List<ContestSubmission> submissions
    ) {

        if (
                participant == null
                        || contest == null
        ) {

            return 0L;
        }


        long contestDurationSeconds =
                getContestDurationSeconds(
                        contest
                );


        if (
                contestDurationSeconds <= 0
        ) {

            return 0L;
        }


        // -----------------------------------------------------
        // START TIME
        // -----------------------------------------------------

        LocalDateTime start =
                participant.getJoinedAt();


        if (
                start == null
        ) {

            start =
                    contest.getStartTime();
        }


        if (
                start == null
        ) {

            return 0L;
        }


        // -----------------------------------------------------
        // NEVER START BEFORE CONTEST START
        // -----------------------------------------------------

        if (
                contest.getStartTime() != null
                        && start.isBefore(
                        contest.getStartTime()
                )
        ) {

            start =
                    contest.getStartTime();
        }


        // -----------------------------------------------------
        // FIND LAST SUBMISSION
        // -----------------------------------------------------

        LocalDateTime lastSubmission =
                null;


        if (
                submissions != null
        ) {

            for (
                    ContestSubmission submission :
                    submissions
            ) {

                if (
                        submission == null
                                || submission
                                .getSubmittedAt() == null
                ) {

                    continue;
                }


                LocalDateTime submittedAt =
                        submission
                                .getSubmittedAt();


                if (
                        lastSubmission == null
                                || submittedAt.isAfter(
                                lastSubmission
                        )
                ) {

                    lastSubmission =
                            submittedAt;
                }
            }
        }


        // -----------------------------------------------------
        // NO SUBMISSIONS
        // -----------------------------------------------------

        if (
                lastSubmission == null
        ) {

            return 0L;
        }


        // -----------------------------------------------------
        // END TIME
        // -----------------------------------------------------

        LocalDateTime end =
                lastSubmission;


        if (
                contest.getEndTime() != null
                        && end.isAfter(
                        contest.getEndTime()
                )
        ) {

            end =
                    contest.getEndTime();
        }


        // -----------------------------------------------------
        // INVALID RANGE
        // -----------------------------------------------------

        if (
                end.isBefore(start)
        ) {

            return 0L;
        }


        long seconds =
                Duration
                        .between(
                                start,
                                end
                        )
                        .getSeconds();


        // -----------------------------------------------------
        // NEVER EXCEED CONTEST DURATION
        // -----------------------------------------------------

        return Math.min(
                Math.max(
                        seconds,
                        0L
                ),
                contestDurationSeconds
        );
    }


    // =========================================================
    // CALCULATE CURRENT USER RANK
    // =========================================================

    private Integer calculateCurrentUserRank(
            Contest contest,
            Long contestId,
            ContestParticipant currentParticipant,
            List<ContestSubmission> allSubmissions
    ) {

        if (
                contest == null
                        || contestId == null
                        || currentParticipant == null
        ) {

            return null;
        }


        // -----------------------------------------------------
        // GET ALL PARTICIPANTS
        //
        // JpaRepository.findAll() is used deliberately so this
        // method does not require a new repository method.
        // -----------------------------------------------------

        List<ContestParticipant> participants =
                participantRepository
                        .findAll()
                        .stream()
                        .filter(
                                participant ->
                                        participant != null
                                                && participant.getContest() != null
                                                && participant.getContest().getId() != null
                                                && contestId.equals(
                                                participant
                                                        .getContest()
                                                        .getId()
                                        )
                        )
                        .toList();


        if (
                participants.isEmpty()
        ) {

            return 1;
        }


        // -----------------------------------------------------
        // CONTEST PROBLEM IDS
        // -----------------------------------------------------

        Set<Long> contestProblemIds =
                getContestProblemIds(
                        contest
                );


        // -----------------------------------------------------
        // BUILD PARTICIPANT STATISTICS
        // -----------------------------------------------------

        List<ParticipantResult> results =
                new ArrayList<>();


        for (
                ContestParticipant participant :
                participants
        ) {

            List<ContestSubmission> participantSubmissions =
                    allSubmissions
                            .stream()
                            .filter(
                                    submission ->
                                            belongsToContest(
                                                    submission,
                                                    contestId
                                            )
                            )
                            .filter(
                                    submission ->
                                            belongsToParticipant(
                                                    submission,
                                                    participant
                                            )
                            )
                            .filter(
                                    submission ->
                                            belongsToContestProblem(
                                                    submission,
                                                    contestProblemIds
                                            )
                            )
                            .filter(
                                    submission ->
                                            submittedDuringContest(
                                                    submission,
                                                    contest
                                            )
                            )
                            .toList();


            Set<Long> solvedIds =
                    getSolvedProblemIds(
                            participantSubmissions
                    );


            int solved =
                    solvedIds.size();


            int participantScore =
                    calculateUserScore(
                            participantSubmissions,
                            contest
                    );


            long participantTime =
                    calculateTimeTakenSeconds(
                            participant,
                            contest,
                            participantSubmissions
                    );


            participantTime =
                    Math.min(
                            participantTime,
                            getContestDurationSeconds(
                                    contest
                            )
                    );


            results.add(
                    new ParticipantResult(
                            participant,
                            participantScore,
                            solved,
                            participantTime
                    )
            );
        }


        // =====================================================
        // SORT
        //
        // 1. Higher score first
        // 2. More solved problems first
        // 3. Lower time first
        // 4. Participant ID for deterministic ordering
        // =====================================================

        results.sort(
                Comparator
                        .comparingInt(
                                ParticipantResult::score
                        )
                        .reversed()
                        .thenComparingInt(
                                ParticipantResult::solvedProblems
                        )
                        .reversed()
                        .thenComparingLong(
                                ParticipantResult::timeTakenSeconds
                        )
                        .thenComparingLong(
                                result ->
                                        result.participant()
                                                .getId() == null
                                                ? Long.MAX_VALUE
                                                : result.participant()
                                                .getId()
                        )
        );


        // =====================================================
        // FIND CURRENT PARTICIPANT
        // =====================================================

        int currentIndex =
                -1;


        for (
                int index = 0;
                index < results.size();
                index++
        ) {

            ContestParticipant participant =
                    results
                            .get(index)
                            .participant();


            if (
                    participant.getId() != null
                            && currentParticipant
                            .getId() != null
                            && participant
                            .getId()
                            .equals(
                                    currentParticipant
                                            .getId()
                            )
            ) {

                currentIndex =
                        index;

                break;
            }
        }


        if (
                currentIndex < 0
        ) {

            return null;
        }


        // =====================================================
        // COMPETITION RANK
        //
        // Example:
        //
        // 100 points
        // 100 points
        // 50 points
        //
        // ranks:
        //
        // 1
        // 1
        // 3
        // =====================================================

        ParticipantResult currentResult =
                results.get(
                        currentIndex
                );


        int rank =
                1;


        for (
                ParticipantResult result :
                results
        ) {

            if (
                    isBetterResult(
                            result,
                            currentResult
                    )
            ) {

                rank++;
            }
        }


        return rank;
    }


    // =========================================================
    // PARTICIPANT MATCH
    // =========================================================

    private boolean belongsToParticipant(
            ContestSubmission submission,
            ContestParticipant participant
    ) {

        if (
                submission == null
                        || participant == null
        ) {

            return false;
        }


        // -----------------------------------------------------
        // BEST MATCH: participant relationship
        // -----------------------------------------------------

        if (
                submission.getParticipant() != null
                        && submission
                        .getParticipant()
                        .getId() != null
                        && participant.getId() != null
        ) {

            return submission
                    .getParticipant()
                    .getId()
                    .equals(
                            participant.getId()
                    );
        }


        // -----------------------------------------------------
        // FALLBACK: USER
        // -----------------------------------------------------

        if (
                submission.getUser() != null
                        && submission.getUser().getId() != null
                        && participant.getUser() != null
                        && participant.getUser().getId() != null
        ) {

            return submission
                    .getUser()
                    .getId()
                    .equals(
                            participant
                                    .getUser()
                                    .getId()
                    );
        }


        return false;
    }


    // =========================================================
    // COMPARE RESULTS
    // =========================================================

    private boolean isBetterResult(
            ParticipantResult first,
            ParticipantResult second
    ) {

        // -----------------------------------------------------
        // HIGHER SCORE IS BETTER
        // -----------------------------------------------------

        if (
                first.score()
                        != second.score()
        ) {

            return first.score()
                    > second.score();
        }


        // -----------------------------------------------------
        // MORE SOLVED IS BETTER
        // -----------------------------------------------------

        if (
                first.solvedProblems()
                        != second.solvedProblems()
        ) {

            return first.solvedProblems()
                    > second.solvedProblems();
        }


        // -----------------------------------------------------
        // LOWER TIME IS BETTER
        // -----------------------------------------------------

        if (
                first.timeTakenSeconds()
                        != second.timeTakenSeconds()
        ) {

            return first.timeTakenSeconds()
                    < second.timeTakenSeconds();
        }


        return false;
    }


    // =========================================================
    // PARTICIPANT RESULT
    // =========================================================

    private record ParticipantResult(
            ContestParticipant participant,
            int score,
            int solvedProblems,
            long timeTakenSeconds
    ) {
    }


    // =========================================================
    // CONTEST DURATION
    // =========================================================

    private long getContestDurationSeconds(
            Contest contest
    ) {

        if (
                contest == null
                        || contest.getStartTime() == null
                        || contest.getEndTime() == null
        ) {

            return 0L;
        }


        if (
                !contest.getEndTime()
                        .isAfter(
                                contest.getStartTime()
                        )
        ) {

            return 0L;
        }


        return Duration
                .between(
                        contest.getStartTime(),
                        contest.getEndTime()
                )
                .getSeconds();
    }


    // =========================================================
    // FORMAT DURATION
    // =========================================================

    private String formatDuration(
            long totalSeconds
    ) {

        if (
                totalSeconds <= 0
        ) {

            return "0 sec";
        }


        long hours =
                totalSeconds /
                        3600;


        long minutes =
                (
                        totalSeconds %
                                3600
                ) /
                        60;


        long seconds =
                totalSeconds %
                        60;


        if (
                hours > 0
        ) {

            return String.format(
                    "%dh %02dm",
                    hours,
                    minutes
            );
        }


        if (
                minutes > 0
        ) {

            return String.format(
                    "%dm %02ds",
                    minutes,
                    seconds
            );
        }


        return String.format(
                "%ds",
                seconds
        );
    }


    // =========================================================
    // CONTEST STATUS
    // =========================================================

    private ContestStatus getContestStatus(
            Contest contest
    ) {

        if (
                contest == null
                        || contest.getStartTime() == null
                        || contest.getEndTime() == null
        ) {

            return ContestStatus.UPCOMING;
        }


        LocalDateTime now =
                LocalDateTime.now();


        if (
                now.isBefore(
                        contest.getStartTime()
                )
        ) {

            return ContestStatus.UPCOMING;
        }


        if (
                now.isBefore(
                        contest.getEndTime()
                )
        ) {

            return ContestStatus.LIVE;
        }


        return ContestStatus.COMPLETED;
    }


    // =========================================================
    // AUTHENTICATED USER
    // =========================================================

    private User getAuthenticatedUser() {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();


        if (
                authentication == null
                        || !authentication.isAuthenticated()
                        || authentication.getName() == null
                        || authentication.getName().isBlank()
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