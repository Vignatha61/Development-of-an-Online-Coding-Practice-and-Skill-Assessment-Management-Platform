package com.codingchallenge.service.impl;

import com.codingchallenge.dto.request.ContestRequest;
import com.codingchallenge.dto.response.ContestResponse;
import com.codingchallenge.entity.Contest;
import com.codingchallenge.entity.ContestParticipant;
import com.codingchallenge.entity.ContestProblem;
import com.codingchallenge.entity.Problem;
import com.codingchallenge.entity.User;
import com.codingchallenge.enums.ContestStatus;
import com.codingchallenge.enums.SubmissionStatus;
import com.codingchallenge.exception.ResourceNotFoundException;
import com.codingchallenge.repository.ContestParticipantRepository;
import com.codingchallenge.repository.ContestProblemRepository;
import com.codingchallenge.repository.ContestRepository;
import com.codingchallenge.repository.ProblemRepository;
import com.codingchallenge.repository.SubmissionRepository;
import com.codingchallenge.repository.UserRepository;
import com.codingchallenge.service.ContestService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional
public class ContestServiceImpl implements ContestService {

    // =========================================================
    // REPOSITORIES
    // =========================================================

    private final ContestRepository contestRepository;

    private final ContestParticipantRepository participantRepository;

    private final ContestProblemRepository contestProblemRepository;

    private final ProblemRepository problemRepository;

    private final UserRepository userRepository;

    private final SubmissionRepository submissionRepository;


    // =========================================================
    // CONSTANTS
    // =========================================================

    private static final int PRACTICE_PERIOD_DAYS = 7;

    private static final int DEFAULT_PROBLEM_POINTS = 100;


    // =========================================================
    // CREATE CONTEST
    // =========================================================

    @Override
    public ContestResponse createContest(
            ContestRequest request
    ) {

        validateContestRequest(request);

        User admin =
                getAuthenticatedUser();

        validateProblemIds(
                request.getProblemIds()
        );

        Contest contest =
                Contest.builder()
                        .title(
                                request.getTitle().trim()
                        )
                        .description(
                                request.getDescription()
                        )
                        .startTime(
                                request.getStartTime()
                        )
                        .endTime(
                                request.getEndTime()
                        )
                        .createdBy(
                                admin
                        )
                        .build();

        contest =
                contestRepository.save(
                        contest
                );

        addProblems(
                contest,
                request.getProblemIds()
        );

        return mapToResponse(
                contest,
                false
        );
    }


    // =========================================================
    // UPDATE CONTEST
    // =========================================================

    @Override
    public ContestResponse updateContest(
            Long contestId,
            ContestRequest request
    ) {

        validateContestRequest(request);

        Contest contest =
                findContest(contestId);

        ContestStatus status =
                getContestStatus(contest);

        if (status == ContestStatus.LIVE) {

            throw new IllegalStateException(
                    "A live contest cannot be edited."
            );
        }

        validateProblemIds(
                request.getProblemIds()
        );

        contest.setTitle(
                request.getTitle().trim()
        );

        contest.setDescription(
                request.getDescription()
        );

        contest.setStartTime(
                request.getStartTime()
        );

        contest.setEndTime(
                request.getEndTime()
        );

        /*
         * Existing contest problem mappings are removed
         * through orphanRemoval.
         */
        contest.getProblems().clear();

        addProblems(
                contest,
                request.getProblemIds()
        );

        contest =
                contestRepository.save(
                        contest
                );

        return mapToResponse(
                contest,
                false
        );
    }


    // =========================================================
    // DELETE CONTEST
    // =========================================================

    @Override
    public void deleteContest(
            Long contestId
    ) {

        Contest contest =
                findContest(contestId);

        ContestStatus status =
                getContestStatus(contest);

        if (status == ContestStatus.LIVE) {

            throw new IllegalStateException(
                    "A live contest cannot be deleted."
            );
        }

        contestRepository.delete(
                contest
        );
    }


    // =========================================================
    // GET ONE
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public ContestResponse getContestById(
            Long contestId
    ) {

        Contest contest =
                findContest(contestId);

        User currentUser =
                getOptionalAuthenticatedUser();

        boolean registered =
                isRegistered(
                        contest,
                        currentUser
                );

        return mapToResponse(
                contest,
                registered
        );
    }


    // =========================================================
    // GET ALL
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<ContestResponse> getAllContests() {

        User currentUser =
                getOptionalAuthenticatedUser();

        return contestRepository
                .findAllByOrderByStartTimeAsc()
                .stream()
                .map(
                        contest ->
                                mapToResponse(
                                        contest,
                                        isRegistered(
                                                contest,
                                                currentUser
                                        )
                                )
                )
                .toList();
    }


    // =========================================================
    // UPCOMING
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<ContestResponse> getUpcomingContests() {

        LocalDateTime now =
                LocalDateTime.now();

        User currentUser =
                getOptionalAuthenticatedUser();

        return contestRepository
                .findByStartTimeAfterOrderByStartTimeAsc(
                        now
                )
                .stream()
                .map(
                        contest ->
                                mapToResponse(
                                        contest,
                                        isRegistered(
                                                contest,
                                                currentUser
                                        )
                                )
                )
                .toList();
    }


    // =========================================================
    // LIVE
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<ContestResponse> getLiveContests() {

        LocalDateTime now =
                LocalDateTime.now();

        User currentUser =
                getOptionalAuthenticatedUser();

        return contestRepository
                .findByStartTimeLessThanEqualAndEndTimeGreaterThanOrderByStartTimeAsc(
                        now,
                        now
                )
                .stream()
                .map(
                        contest ->
                                mapToResponse(
                                        contest,
                                        isRegistered(
                                                contest,
                                                currentUser
                                        )
                                )
                )
                .toList();
    }


    // =========================================================
    // COMPLETED
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<ContestResponse> getCompletedContests() {

        LocalDateTime now =
                LocalDateTime.now();

        User currentUser =
                getOptionalAuthenticatedUser();

        return contestRepository
                .findByEndTimeBeforeOrderByEndTimeDesc(
                        now
                )
                .stream()
                .map(
                        contest ->
                                mapToResponse(
                                        contest,
                                        isRegistered(
                                                contest,
                                                currentUser
                                        )
                                )
                )
                .toList();
    }


    // =========================================================
    // REGISTER
    // =========================================================

    @Override
    public ContestResponse registerForContest(
            Long contestId
    ) {

        Contest contest =
                findContest(contestId);

        User user =
                getAuthenticatedUser();

        ContestStatus status =
                getContestStatus(contest);

        // -----------------------------------------------------
        // Registration is only allowed before the contest starts
        // -----------------------------------------------------

        if (status == ContestStatus.LIVE) {

            throw new IllegalStateException(
                    "Registration is closed because the contest has already started."
            );
        }

        if (status == ContestStatus.COMPLETED) {

            throw new IllegalStateException(
                    "Registration is closed for this contest."
            );
        }

        if (status == ContestStatus.CANCELLED) {

            throw new IllegalStateException(
                    "This contest has been cancelled."
            );
        }

        // -----------------------------------------------------
        // Already registered
        // -----------------------------------------------------

        if (
                participantRepository
                        .existsByContestIdAndUserId(
                                contestId,
                                user.getId()
                        )
        ) {

            return mapToResponse(
                    contest,
                    true
            );
        }

        // -----------------------------------------------------
        // Create participant
        // -----------------------------------------------------

        ContestParticipant participant =
                ContestParticipant.builder()
                        .contest(contest)
                        .user(user)
                        .score(0)
                        .rank(null)
                        .joinedAt(LocalDateTime.now())
                        .build();

        participantRepository.save(
                participant
        );

        return mapToResponse(
                contest,
                true
        );
    }


    // =========================================================
    // START CONTEST
    // =========================================================

    @Override
    public ContestResponse startContest(
            Long contestId
    ) {

        Contest contest =
                findContest(contestId);

        User user =
                getAuthenticatedUser();

        ContestStatus status =
                getContestStatus(contest);

        // -----------------------------------------------------
        // Contest must be live
        // -----------------------------------------------------

        if (status != ContestStatus.LIVE) {

            if (status == ContestStatus.UPCOMING) {

                throw new IllegalStateException(
                        "The contest has not started yet."
                );
            }

            throw new IllegalStateException(
                    "The contest has already ended."
            );
        }

        // -----------------------------------------------------
        // User must be registered
        // -----------------------------------------------------

        ContestParticipant participant =
                participantRepository
                        .findByContestIdAndUserId(
                                contestId,
                                user.getId()
                        )
                        .orElseThrow(
                                () ->
                                        new IllegalStateException(
                                                "You must register for the contest before starting it."
                                        )
                        );

        // -----------------------------------------------------
        // Build response
        // -----------------------------------------------------

        ContestResponse response =
                mapToResponse(
                        contest,
                        true
                );

        /*
         * The endpoint itself represents the explicit
         * Start Contest action.
         */
        response.setStarted(true);

        response.setProblems(
                buildContestProblems(
                        contest,
                        user
                )
        );

        response.setCurrentUserScore(
                safeScore(
                        participant.getScore()
                )
        );

        response.setCurrentUserRank(
                participant.getRank()
        );

        return response;
    }


    // =========================================================
    // CONTEST LEADERBOARD
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<ContestResponse> getContestLeaderboard(
            Long contestId
    ) {

        Contest contest =
                findContest(contestId);

        ContestStatus status =
                getContestStatus(contest);

        if (status != ContestStatus.COMPLETED) {

            throw new IllegalStateException(
                    "Contest leaderboard is available after the contest ends."
            );
        }

        List<ContestParticipant> participants =
                participantRepository
                        .findByContestIdOrderByScoreDescJoinedAtAsc(
                                contestId
                        );

        /*
         * Recalculate ranks from the current contest scores.
         *
         * Competition ranking:
         *
         * Score:
         * 300 -> Rank 1
         * 200 -> Rank 2
         * 200 -> Rank 2
         * 100 -> Rank 4
         */
        updateParticipantRanks(
                participants
        );

        List<ContestResponse> result =
                new ArrayList<>();

        for (
                ContestParticipant participant :
                participants
        ) {

            User participantUser =
                    participant.getUser();

            ContestResponse response =
                    ContestResponse.builder()
                            .id(
                                    contest.getId()
                            )
                            .title(
                                    contest.getTitle()
                            )
                            .description(
                                    contest.getDescription()
                            )
                            .startTime(
                                    contest.getStartTime()
                            )
                            .endTime(
                                    contest.getEndTime()
                            )
                            .status(
                                    ContestStatus.COMPLETED
                            )
                            .createdById(
                                    contest.getCreatedBy() == null
                                            ? null
                                            : contest
                                            .getCreatedBy()
                                            .getId()
                            )
                            .createdByUsername(
                                    contest.getCreatedBy() == null
                                            ? null
                                            : contest
                                            .getCreatedBy()
                                            .getUsername()
                            )
                            .problemCount(
                                    contest.getProblems() == null
                                            ? 0
                                            : contest
                                            .getProblems()
                                            .size()
                            )
                            .participantCount(
                                    participants.size()
                            )
                            .registered(true)
                            .started(true)
                            .currentUserScore(
                                    safeScore(
                                            participant.getScore()
                                    )
                            )
                            .currentUserRank(
                                    participant.getRank()
                            )
                            .practiceAvailable(
                                    isPracticeAvailable(
                                            contest
                                    )
                            )
                            .practiceEndTime(
                                    getPracticeEndTime(
                                            contest
                                    )
                            )
                            .problems(
                                    buildContestProblems(
                                            contest,
                                            participantUser
                                    )
                            )
                            .build();

            result.add(
                    response
            );
        }

        return result;
    }


    // =========================================================
    // MY CONTEST RESULT
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public ContestResponse getMyContestResult(
            Long contestId
    ) {

        Contest contest =
                findContest(contestId);

        User user =
                getAuthenticatedUser();

        ContestStatus status =
                getContestStatus(contest);

        if (status != ContestStatus.COMPLETED) {

            throw new IllegalStateException(
                    "Contest results are available after the contest ends."
            );
        }

        ContestParticipant participant =
                participantRepository
                        .findByContestIdAndUserId(
                                contestId,
                                user.getId()
                        )
                        .orElseThrow(
                                () ->
                                        new IllegalStateException(
                                                "You did not participate in this contest."
                                        )
                        );

        List<ContestParticipant> participants =
                participantRepository
                        .findByContestIdOrderByScoreDescJoinedAtAsc(
                                contestId
                        );

        updateParticipantRanks(
                participants
        );

        /*
         * Refresh participant after rank calculation.
         */
        Integer currentRank =
                participants
                        .stream()
                        .filter(
                                item ->
                                        item.getId()
                                                .equals(
                                                        participant.getId()
                                                )
                        )
                        .map(
                                ContestParticipant::getRank
                        )
                        .findFirst()
                        .orElse(
                                participant.getRank()
                        );

        boolean practiceAvailable =
                isPracticeAvailable(
                        contest
                );

        return ContestResponse.builder()
                .id(
                        contest.getId()
                )
                .title(
                        contest.getTitle()
                )
                .description(
                        contest.getDescription()
                )
                .startTime(
                        contest.getStartTime()
                )
                .endTime(
                        contest.getEndTime()
                )
                .status(
                        ContestStatus.COMPLETED
                )
                .createdById(
                        contest.getCreatedBy() == null
                                ? null
                                : contest
                                .getCreatedBy()
                                .getId()
                )
                .createdByUsername(
                        contest.getCreatedBy() == null
                                ? null
                                : contest
                                .getCreatedBy()
                                .getUsername()
                )
                .problemCount(
                        contest.getProblems() == null
                                ? 0
                                : contest
                                .getProblems()
                                .size()
                )
                .participantCount(
                        participants.size()
                )
                .registered(true)
                .started(true)
                .currentUserScore(
                        safeScore(
                                participant.getScore()
                        )
                )
                .currentUserRank(
                        currentRank
                )
                .practiceAvailable(
                        practiceAvailable
                )
                .practiceEndTime(
                        getPracticeEndTime(
                                contest
                        )
                )
                .problems(
                        practiceAvailable
                                ? buildContestProblems(
                                contest,
                                user
                        )
                                : List.of()
                )
                .build();
    }


    // =========================================================
    // CONTEST PROBLEM ACCESS
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public ContestResponse getContestProblemAccess(
            Long contestId,
            Long problemId
    ) {

        Contest contest =
                findContest(contestId);

        User user =
                getAuthenticatedUser();

        // -----------------------------------------------------
        // Verify problem belongs to contest
        // -----------------------------------------------------

        ContestProblem contestProblem =
                contestProblemRepository
                        .findByContestIdOrderByOrderIndexAsc(
                                contestId
                        )
                        .stream()
                        .filter(
                                cp ->
                                        cp.getProblem() != null
                                                &&
                                                cp.getProblem()
                                                        .getId()
                                                        .equals(
                                                                problemId
                                                        )
                        )
                        .findFirst()
                        .orElseThrow(
                                () ->
                                        new ResourceNotFoundException(
                                                "Problem is not part of this contest."
                                        )
                        );

        // -----------------------------------------------------
        // Verify registration
        // -----------------------------------------------------

        boolean registered =
                participantRepository
                        .existsByContestIdAndUserId(
                                contestId,
                                user.getId()
                        );

        if (!registered) {

            throw new IllegalStateException(
                    "You are not registered for this contest."
            );
        }

        ContestStatus status =
                getContestStatus(contest);

        // -----------------------------------------------------
        // Upcoming
        // -----------------------------------------------------

        if (status == ContestStatus.UPCOMING) {

            throw new IllegalStateException(
                    "Contest problems are not available before the contest starts."
            );
        }

        // -----------------------------------------------------
        // Completed
        // -----------------------------------------------------

        if (
                status == ContestStatus.COMPLETED
                        &&
                        !isPracticeAvailable(contest)
        ) {

            throw new IllegalStateException(
                    "The contest practice period has ended."
            );
        }

        // -----------------------------------------------------
        // Solved state
        // -----------------------------------------------------

        boolean solved =
                hasAcceptedSubmission(
                        user.getId(),
                        problemId
                );

        // -----------------------------------------------------
        // Live solved problem is locked.
        //
        // During practice, solved problems are not locked.
        // -----------------------------------------------------

        boolean locked =
                status == ContestStatus.LIVE
                        &&
                        solved;

        ContestResponse.ContestProblemResponse
                problemResponse =
                ContestResponse
                        .ContestProblemResponse
                        .builder()
                        .id(
                                contestProblem.getId()
                        )
                        .problemId(
                                contestProblem
                                        .getProblem()
                                        .getId()
                        )
                        .title(
                                contestProblem
                                        .getProblem()
                                        .getTitle()
                        )
                        .difficulty(
                                contestProblem
                                        .getProblem()
                                        .getDifficulty() == null
                                        ? null
                                        : contestProblem
                                        .getProblem()
                                        .getDifficulty()
                                        .name()
                        )
                        .orderIndex(
                                contestProblem.getOrderIndex()
                        )
                        .points(
                                contestProblem.getPoints()
                        )
                        .solved(
                                solved
                        )
                        .locked(
                                locked
                        )
                        .build();

        return ContestResponse.builder()
                .id(
                        contest.getId()
                )
                .title(
                        contest.getTitle()
                )
                .description(
                        contest.getDescription()
                )
                .startTime(
                        contest.getStartTime()
                )
                .endTime(
                        contest.getEndTime()
                )
                .status(
                        status
                )
                .createdById(
                        contest.getCreatedBy() == null
                                ? null
                                : contest
                                .getCreatedBy()
                                .getId()
                )
                .createdByUsername(
                        contest.getCreatedBy() == null
                                ? null
                                : contest
                                .getCreatedBy()
                                .getUsername()
                )
                .problemCount(
                        contest.getProblems() == null
                                ? 0
                                : contest
                                .getProblems()
                                .size()
                )
                .participantCount(
                        (int)
                                participantRepository
                                        .countByContestId(
                                                contestId
                                        )
                )
                .registered(true)
                .started(
                        status == ContestStatus.LIVE
                )
                .practiceAvailable(
                        isPracticeAvailable(
                                contest
                        )
                )
                .practiceEndTime(
                        getPracticeEndTime(
                                contest
                        )
                )
                .currentUserScore(
                        getParticipantScore(
                                contestId,
                                user.getId()
                        )
                )
                .currentUserRank(
                        getParticipantRank(
                                contestId,
                                user.getId()
                        )
                )
                .problems(
                        List.of(
                                problemResponse
                        )
                )
                .build();
    }


    // =========================================================
    // BUILD CONTEST PROBLEMS
    // =========================================================

    private List<ContestResponse.ContestProblemResponse>
    buildContestProblems(
            Contest contest,
            User user
    ) {

        if (contest == null || user == null) {
            return List.of();
        }

        ContestStatus status =
                getContestStatus(contest);

        // -----------------------------------------------------
        // Upcoming = hidden
        // -----------------------------------------------------

        if (status == ContestStatus.UPCOMING) {
            return List.of();
        }

        // -----------------------------------------------------
        // Completed outside practice = hidden
        // -----------------------------------------------------

        if (
                status == ContestStatus.COMPLETED
                        &&
                        !isPracticeAvailable(contest)
        ) {

            return List.of();
        }

        return contestProblemRepository
                .findByContestIdOrderByOrderIndexAsc(
                        contest.getId()
                )
                .stream()
                .map(
                        contestProblem ->
                                buildContestProblemResponse(
                                        contestProblem,
                                        user
                                )
                )
                .toList();
    }


    // =========================================================
    // BUILD ONE CONTEST PROBLEM
    // =========================================================

    private ContestResponse.ContestProblemResponse
    buildContestProblemResponse(
            ContestProblem contestProblem,
            User user
    ) {

        if (
                contestProblem == null
                        ||
                        contestProblem.getProblem() == null
                        ||
                        user == null
        ) {

            return null;
        }

        Problem problem =
                contestProblem.getProblem();

        Long problemId =
                problem.getId();

        boolean solved =
                hasAcceptedSubmission(
                        user.getId(),
                        problemId
                );

        ContestStatus status =
                getContestStatus(
                        contestProblem.getContest()
                );

        boolean locked =
                status == ContestStatus.LIVE
                        &&
                        solved;

        return ContestResponse
                .ContestProblemResponse
                .builder()
                .id(
                        contestProblem.getId()
                )
                .problemId(
                        problemId
                )
                .title(
                        problem.getTitle()
                )
                .difficulty(
                        problem.getDifficulty() == null
                                ? null
                                : problem
                                .getDifficulty()
                                .name()
                )
                .orderIndex(
                        contestProblem.getOrderIndex()
                )
                .points(
                        contestProblem.getPoints()
                )
                .solved(
                        solved
                )
                .locked(
                        locked
                )
                .build();
    }


    // =========================================================
    // CHECK ACCEPTED SUBMISSION
    // =========================================================

    private boolean hasAcceptedSubmission(
            Long userId,
            Long problemId
    ) {

        if (
                userId == null
                        ||
                        problemId == null
        ) {

            return false;
        }

        return submissionRepository
                .existsByUserIdAndProblemIdAndStatus(
                        userId,
                        problemId,
                        SubmissionStatus.ACCEPTED
                );
    }


    // =========================================================
    // PARTICIPANT SCORE
    // =========================================================

    private Integer getParticipantScore(
            Long contestId,
            Long userId
    ) {

        if (
                contestId == null
                        ||
                        userId == null
        ) {

            return 0;
        }

        return participantRepository
                .findByContestIdAndUserId(
                        contestId,
                        userId
                )
                .map(
                        participant ->
                                safeScore(
                                        participant.getScore()
                                )
                )
                .orElse(0);
    }


    // =========================================================
    // PARTICIPANT RANK
    // =========================================================

    private Integer getParticipantRank(
            Long contestId,
            Long userId
    ) {

        if (
                contestId == null
                        ||
                        userId == null
        ) {

            return null;
        }

        return participantRepository
                .findByContestIdAndUserId(
                        contestId,
                        userId
                )
                .map(
                        ContestParticipant::getRank
                )
                .orElse(null);
    }


    // =========================================================
    // UPDATE PARTICIPANT RANKS
    // =========================================================
    //
    // Competition ranking:
    //
    // 500 -> 1
    // 300 -> 2
    // 300 -> 2
    // 100 -> 4
    //
    // This method updates the rank field in the existing
    // contest_participants table.
    // =========================================================

    private void updateParticipantRanks(
            List<ContestParticipant> participants
    ) {

        if (
                participants == null
                        ||
                        participants.isEmpty()
        ) {
            return;
        }

        int previousScore =
                Integer.MIN_VALUE;

        int currentRank = 0;

        for (
                int index = 0;
                index < participants.size();
                index++
        ) {

            ContestParticipant participant =
                    participants.get(index);

            int score =
                    safeScore(
                            participant.getScore()
                    );

            if (
                    index == 0
                            ||
                            score != previousScore
            ) {

                currentRank =
                        index + 1;
            }

            participant.setRank(
                    currentRank
            );

            previousScore =
                    score;
        }

        participantRepository.saveAll(
                participants
        );
    }


    // =========================================================
    // PRACTICE ACCESS
    // =========================================================

    private boolean isPracticeAvailable(
            Contest contest
    ) {

        if (
                contest == null
                        ||
                        contest.getEndTime() == null
        ) {

            return false;
        }

        LocalDateTime now =
                LocalDateTime.now();

        LocalDateTime practiceEnd =
                getPracticeEndTime(
                        contest
                );

        /*
         * Practice starts immediately after contest end.
         *
         * At exactly endTime, the contest is considered
         * completed but practice has not yet started.
         */
        return now.isAfter(
                contest.getEndTime()
        )
                &&
                now.isBefore(
                        practiceEnd
                );
    }


    // =========================================================
    // PRACTICE END TIME
    // =========================================================

    private LocalDateTime getPracticeEndTime(
            Contest contest
    ) {

        if (
                contest == null
                        ||
                        contest.getEndTime() == null
        ) {

            return null;
        }

        return contest
                .getEndTime()
                .plusDays(
                        PRACTICE_PERIOD_DAYS
                );
    }


    // =========================================================
    // ADD CONTEST PROBLEMS
    // =========================================================
    //
    // IMPORTANT:
    //
    // LinkedHashSet is used so the original admin selection
    // order is preserved while duplicates are still removed.
    //
    // validateProblemIds() already rejects duplicates, so the
    // order remains exactly the order sent by the frontend.
    // =========================================================

    private void addProblems(
            Contest contest,
            List<Long> problemIds
    ) {

        Set<Long> orderedIds =
                new LinkedHashSet<>(
                        problemIds
                );

        int order =
                1;

        for (Long problemId : orderedIds) {

            Problem problem =
                    problemRepository
                            .findById(
                                    problemId
                            )
                            .orElseThrow(
                                    () ->
                                            new ResourceNotFoundException(
                                                    "Problem not found: " +
                                                            problemId
                                            )
                            );

            ContestProblem contestProblem =
                    ContestProblem.builder()
                            .contest(
                                    contest
                            )
                            .problem(
                                    problem
                            )
                            .orderIndex(
                                    order++
                            )
                            .points(
                                    DEFAULT_PROBLEM_POINTS
                            )
                            .build();

            contest.getProblems().add(
                    contestProblem
            );
        }
    }


    // =========================================================
    // VALIDATE CONTEST REQUEST
    // =========================================================

    private void validateContestRequest(
            ContestRequest request
    ) {

        if (request == null) {

            throw new IllegalArgumentException(
                    "Contest request is required."
            );
        }

        if (
                request.getTitle() == null
                        ||
                        request.getTitle().isBlank()
        ) {

            throw new IllegalArgumentException(
                    "Contest title is required."
            );
        }

        if (
                request.getStartTime() == null
        ) {

            throw new IllegalArgumentException(
                    "Contest start time is required."
            );
        }

        if (
                request.getEndTime() == null
        ) {

            throw new IllegalArgumentException(
                    "Contest end time is required."
            );
        }

        if (
                !request.getEndTime()
                        .isAfter(
                                request.getStartTime()
                        )
        ) {

            throw new IllegalArgumentException(
                    "Contest end time must be after start time."
            );
        }

        if (
                request.getProblemIds() == null
                        ||
                        request.getProblemIds().isEmpty()
        ) {

            throw new IllegalArgumentException(
                    "At least one contest problem is required."
            );
        }
    }


    // =========================================================
    // VALIDATE PROBLEM IDS
    // =========================================================

    private void validateProblemIds(
            List<Long> problemIds
    ) {

        if (
                problemIds == null
                        ||
                        problemIds.isEmpty()
        ) {

            throw new IllegalArgumentException(
                    "At least one problem must be selected."
            );
        }

        Set<Long> uniqueIds =
                new HashSet<>();

        for (Long problemId : problemIds) {

            if (problemId == null) {

                throw new IllegalArgumentException(
                        "Problem ID cannot be null."
                );
            }

            if (
                    !uniqueIds.add(
                            problemId
                    )
            ) {

                throw new IllegalArgumentException(
                        "Duplicate problem ID: " +
                                problemId
                );
            }

            if (
                    !problemRepository
                            .existsById(
                                    problemId
                            )
            ) {

                throw new ResourceNotFoundException(
                        "Problem not found: " +
                                problemId
                );
            }
        }
    }


    // =========================================================
    // FIND CONTEST
    // =========================================================

    private Contest findContest(
            Long contestId
    ) {

        if (contestId == null) {

            throw new IllegalArgumentException(
                    "Contest ID is required."
            );
        }

        return contestRepository
                .findById(
                        contestId
                )
                .orElseThrow(
                        () ->
                                new ResourceNotFoundException(
                                        "Contest not found."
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

            return ContestStatus.CANCELLED;
        }

        if (
                contest.getStartTime() == null
                        ||
                        contest.getEndTime() == null
        ) {

            return ContestStatus.CANCELLED;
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
    // MAP CONTEST RESPONSE
    // =========================================================

    private ContestResponse mapToResponse(
            Contest contest,
            boolean registered
    ) {

        if (contest == null) {

            throw new IllegalArgumentException(
                    "Contest is required."
            );
        }

        ContestStatus status =
                getContestStatus(
                        contest
                );

        User currentUser =
                getOptionalAuthenticatedUser();

        List<ContestResponse.ContestProblemResponse>
                problems =
                List.of();

        /*
         * Upcoming:
         * problems remain hidden.
         *
         * Live:
         * registered users receive problem information.
         *
         * Completed:
         * registered users receive problems only during
         * the 7-day practice period.
         */
        if (
                currentUser != null
                        &&
                        registered
        ) {

            if (status == ContestStatus.LIVE) {

                problems =
                        buildContestProblems(
                                contest,
                                currentUser
                        );
            }

            if (
                    status == ContestStatus.COMPLETED
                            &&
                            isPracticeAvailable(
                                    contest
                            )
            ) {

                problems =
                        buildContestProblems(
                                contest,
                                currentUser
                        );
            }
        }

        Integer currentUserScore =
                null;

        Integer currentUserRank =
                null;

        if (
                currentUser != null
                        &&
                        registered
        ) {

            currentUserScore =
                    getParticipantScore(
                            contest.getId(),
                            currentUser.getId()
                    );

            currentUserRank =
                    getParticipantRank(
                            contest.getId(),
                            currentUser.getId()
                    );
        }

        /*
         * Important:
         *
         * Because there is no started_at column in the database,
         * this normal GET response cannot know whether the user
         * explicitly clicked Start Contest.
         *
         * Therefore:
         *
         * LIVE + registered -> started=false here
         * POST /{id}/start  -> started=true
         *
         * The frontend should store/use the returned start response.
         */
        boolean started =
                false;

        if (status == ContestStatus.COMPLETED && registered) {
            started = true;
        }

        return ContestResponse
                .builder()
                .id(
                        contest.getId()
                )
                .title(
                        contest.getTitle()
                )
                .description(
                        contest.getDescription()
                )
                .startTime(
                        contest.getStartTime()
                )
                .endTime(
                        contest.getEndTime()
                )
                .status(
                        status
                )
                .createdById(
                        contest.getCreatedBy() == null
                                ? null
                                : contest
                                .getCreatedBy()
                                .getId()
                )
                .createdByUsername(
                        contest.getCreatedBy() == null
                                ? null
                                : contest
                                .getCreatedBy()
                                .getUsername()
                )
                .problemCount(
                        contest.getProblems() == null
                                ? 0
                                : contest
                                .getProblems()
                                .size()
                )
                .participantCount(
                        (int)
                                participantRepository
                                        .countByContestId(
                                                contest.getId()
                                        )
                )
                .registered(
                        registered
                )
                .started(
                        started
                )
                .currentUserScore(
                        status == ContestStatus.COMPLETED
                                &&
                                registered
                                ? currentUserScore
                                : null
                )
                .currentUserRank(
                        status == ContestStatus.COMPLETED
                                &&
                                registered
                                ? currentUserRank
                                : null
                )
                .practiceAvailable(
                        status == ContestStatus.COMPLETED
                                &&
                                isPracticeAvailable(
                                        contest
                                )
                )
                .practiceEndTime(
                        status == ContestStatus.COMPLETED
                                ? getPracticeEndTime(
                                contest
                        )
                                : null
                )
                .problems(
                        problems
                )
                .build();
    }


    // =========================================================
    // CHECK REGISTRATION
    // =========================================================

    private boolean isRegistered(
            Contest contest,
            User user
    ) {

        if (
                contest == null
                        ||
                        user == null
        ) {

            return false;
        }

        return participantRepository
                .existsByContestIdAndUserId(
                        contest.getId(),
                        user.getId()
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

        if (
                authentication == null
                        ||
                        !authentication.isAuthenticated()
                        ||
                        authentication.getName() == null
                        ||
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


    // =========================================================
    // OPTIONAL AUTHENTICATED USER
    // =========================================================

    private User getOptionalAuthenticatedUser() {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        if (
                authentication == null
                        ||
                        !authentication.isAuthenticated()
                        ||
                        authentication.getName() == null
                        ||
                        authentication.getName().isBlank()
                        ||
                        "anonymousUser".equalsIgnoreCase(
                                authentication.getName()
                        )
        ) {

            return null;
        }

        try {

            return getAuthenticatedUser();

        } catch (Exception ignored) {

            return null;
        }
    }


    // =========================================================
    // SAFE SCORE
    // =========================================================

    private int safeScore(
            Integer score
    ) {

        return score == null
                ? 0
                : score;
    }
}