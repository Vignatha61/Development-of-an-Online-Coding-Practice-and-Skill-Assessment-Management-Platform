package com.codingchallenge.service.impl;

import com.codingchallenge.dto.request.AdminContestManagementRequest;
import com.codingchallenge.dto.request.ProblemRequest;
import com.codingchallenge.dto.request.TestCaseRequest;
import com.codingchallenge.dto.response.AdminContestManagementResponse;
import com.codingchallenge.entity.Contest;
import com.codingchallenge.entity.ContestProblem;
import com.codingchallenge.entity.Problem;
import com.codingchallenge.entity.TestCase;
import com.codingchallenge.entity.User;
import com.codingchallenge.enums.ContestStatus;
import com.codingchallenge.exception.ResourceNotFoundException;
import com.codingchallenge.repository.ContestParticipantRepository;
import com.codingchallenge.repository.ContestProblemRepository;
import com.codingchallenge.repository.ContestRepository;
import com.codingchallenge.repository.ProblemRepository;
import com.codingchallenge.repository.TestCaseRepository;
import com.codingchallenge.repository.UserRepository;
import com.codingchallenge.service.AdminContestManagementService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional
public class AdminContestManagementServiceImpl
        implements AdminContestManagementService {

    private final ContestRepository contestRepository;

    private final ContestProblemRepository contestProblemRepository;

    private final ContestParticipantRepository contestParticipantRepository;

    private final ProblemRepository problemRepository;

    private final TestCaseRepository testCaseRepository;

    private final UserRepository userRepository;


    // =========================================================
    // CREATE CONTEST
    // =========================================================

    @Override
    public AdminContestManagementResponse createContest(
            AdminContestManagementRequest request
    ) {

        validateAdmin();

        validateRequest(request);

        User admin = getAuthenticatedUser();

        Contest contest = Contest.builder()
                .title(request.getTitle().trim())
                .description(request.getDescription())
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .createdBy(admin)
                .build();

        contest = contestRepository.saveAndFlush(contest);

        int orderIndex = 1;

        // =====================================================
        // ADD EXISTING PROBLEMS
        // =====================================================

        if (request.getExistingProblemIds() != null) {

            Set<Long> uniqueProblemIds =
                    new LinkedHashSet<>(
                            request.getExistingProblemIds()
                    );

            for (Long problemId : uniqueProblemIds) {

                if (problemId == null) {
                    continue;
                }

                Problem problem =
                        problemRepository.findById(problemId)
                                .orElseThrow(
                                        () -> new ResourceNotFoundException(
                                                "Problem not found with id: "
                                                        + problemId
                                        )
                                );

                ContestProblem contestProblem =
                        ContestProblem.builder()
                                .contest(contest)
                                .problem(problem)
                                .orderIndex(orderIndex++)
                                .points(100)
                                .build();

                contestProblemRepository.save(
                        contestProblem
                );
            }
        }

        // =====================================================
        // CREATE NEW PROBLEMS
        // =====================================================

        if (request.getNewProblems() != null) {

            for (ProblemRequest problemRequest :
                    request.getNewProblems()) {

                if (problemRequest == null) {
                    continue;
                }

                validateNewProblem(problemRequest);

                Problem newProblem =
                        createNewProblem(problemRequest);

                ContestProblem contestProblem =
                        ContestProblem.builder()
                                .contest(contest)
                                .problem(newProblem)
                                .orderIndex(orderIndex++)
                                .points(100)
                                .build();

                contestProblemRepository.save(
                        contestProblem
                );
            }
        }

        contestRepository.flush();

        return mapResponse(contest);
    }


    // =========================================================
    // UPDATE CONTEST
    // =========================================================

    @Override
    public AdminContestManagementResponse updateContest(
            Long contestId,
            AdminContestManagementRequest request
    ) {

        validateAdmin();

        validateRequest(request);

        if (contestId == null || contestId <= 0) {
            throw new IllegalArgumentException(
                    "Contest ID is required."
            );
        }

        Contest contest = findContest(contestId);

        ContestStatus currentStatus =
                getContestStatus(contest);

        // -----------------------------------------------------
        // Live contests remain protected.
        // -----------------------------------------------------

        if (currentStatus == ContestStatus.LIVE) {

            throw new IllegalStateException(
                    "A live contest cannot be edited."
            );
        }

        // -----------------------------------------------------
        // Update basic contest information.
        // -----------------------------------------------------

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

        contestRepository.save(contest);

        // -----------------------------------------------------
        // IMPORTANT:
        //
        // Explicitly delete old contest-problem rows.
        //
        // We do NOT rely only on:
        //
        //     contest.getProblems().clear()
        //
        // because contest_problems has:
        //
        //     UNIQUE(contest_id, order_index)
        //
        // -----------------------------------------------------

        contestProblemRepository.deleteByContestId(
                contestId
        );

        contestProblemRepository.flush();

        // Keep the managed entity collection synchronized.
        if (contest.getProblems() != null) {
            contest.getProblems().clear();
        }

        int orderIndex = 1;

        // =====================================================
        // ADD EXISTING PROBLEMS
        // =====================================================

        if (request.getExistingProblemIds() != null) {

            Set<Long> uniqueProblemIds =
                    new LinkedHashSet<>(
                            request.getExistingProblemIds()
                    );

            for (Long problemId : uniqueProblemIds) {

                if (problemId == null) {
                    continue;
                }

                Problem problem =
                        problemRepository.findById(problemId)
                                .orElseThrow(
                                        () -> new ResourceNotFoundException(
                                                "Problem not found with id: "
                                                        + problemId
                                        )
                                );

                ContestProblem contestProblem =
                        ContestProblem.builder()
                                .contest(contest)
                                .problem(problem)
                                .orderIndex(orderIndex++)
                                .points(100)
                                .build();

                contestProblemRepository.save(
                        contestProblem
                );
            }
        }

        // =====================================================
        // ADD NEW PROBLEMS
        // =====================================================

        if (request.getNewProblems() != null) {

            for (ProblemRequest problemRequest :
                    request.getNewProblems()) {

                if (problemRequest == null) {
                    continue;
                }

                validateNewProblem(problemRequest);

                Problem newProblem =
                        createNewProblem(problemRequest);

                ContestProblem contestProblem =
                        ContestProblem.builder()
                                .contest(contest)
                                .problem(newProblem)
                                .orderIndex(orderIndex++)
                                .points(100)
                                .build();

                contestProblemRepository.save(
                        contestProblem
                );
            }
        }

        // -----------------------------------------------------
        // Make sure all inserts/deletes are executed before
        // returning the response.
        // -----------------------------------------------------

        contestProblemRepository.flush();

        contestRepository.flush();

        // -----------------------------------------------------
        // Reload the contest so the response contains the
        // actual current database state.
        // -----------------------------------------------------

        Contest updatedContest =
                findContest(contestId);

        return mapResponse(updatedContest);
    }


    // =========================================================
    // GET ONE
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public AdminContestManagementResponse getContest(
            Long contestId
    ) {

        validateAdmin();

        return mapResponse(
                findContest(contestId)
        );
    }


    // =========================================================
    // GET ALL
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<AdminContestManagementResponse>
    getAllContests() {

        validateAdmin();

        return contestRepository
                .findAllByOrderByStartTimeAsc()
                .stream()
                .map(this::mapResponse)
                .toList();
    }


    // =========================================================
    // DELETE CONTEST
    // =========================================================

    @Override
    public void deleteContest(
            Long contestId
    ) {

        validateAdmin();

        if (contestId == null || contestId <= 0) {
            throw new IllegalArgumentException(
                    "Contest ID is required."
            );
        }

        Contest contest =
                findContest(contestId);

        ContestStatus currentStatus =
                getContestStatus(contest);

        // -----------------------------------------------------
        // Keep live contests protected.
        // -----------------------------------------------------

        if (currentStatus == ContestStatus.LIVE) {

            throw new IllegalStateException(
                    "A live contest cannot be deleted."
            );
        }

        // -----------------------------------------------------
        // Explicitly remove participants first.
        // -----------------------------------------------------

        contestParticipantRepository.deleteByContestId(
                contestId
        );

        contestParticipantRepository.flush();

        // -----------------------------------------------------
        // Explicitly remove contest problems.
        // -----------------------------------------------------

        contestProblemRepository.deleteByContestId(
                contestId
        );

        contestProblemRepository.flush();

        // -----------------------------------------------------
        // Synchronize the managed collections.
        // -----------------------------------------------------

        if (contest.getParticipants() != null) {
            contest.getParticipants().clear();
        }

        if (contest.getProblems() != null) {
            contest.getProblems().clear();
        }

        // -----------------------------------------------------
        // Now delete the parent contest.
        // -----------------------------------------------------

        contestRepository.delete(contest);

        contestRepository.flush();
    }


    // =========================================================
    // CREATE NEW PROBLEM
    // =========================================================

    private Problem createNewProblem(
            ProblemRequest request
    ) {

        Problem problem =
                Problem.builder()
                        .title(request.getTitle())
                        .description(request.getDescription())
                        .difficulty(request.getDifficulty())
                        .topic(request.getTopic())
                        .tags(request.getTags())
                        .approach(request.getApproach())
                        .inputFormat(request.getInputFormat())
                        .outputFormat(request.getOutputFormat())
                        .constraints(request.getConstraints())
                        .sampleInput(request.getSampleInput())
                        .sampleOutput(request.getSampleOutput())
                        .javaStarterCode(
                                request.getJavaStarterCode()
                        )
                        .pythonStarterCode(
                                request.getPythonStarterCode()
                        )
                        .cppStarterCode(
                                request.getCppStarterCode()
                        )
                        .javascriptStarterCode(
                                request.getJavascriptStarterCode()
                        )
                        .hints(request.getHints())
                        .editorial(request.getEditorial())
                        .editorialUnlockAttempts(
                                request.getEditorialUnlockAttempts() == null
                                        ? 3
                                        : request.getEditorialUnlockAttempts()
                        )
                        .createdAt(LocalDateTime.now())
                        .build();

        Problem saved =
                problemRepository.saveAndFlush(problem);

        // =====================================================
        // CREATE TEST CASES
        // =====================================================

        if (request.getTestCases() != null) {

            Set<Integer> orderIndexes =
                    new HashSet<>();

            for (TestCaseRequest tc :
                    request.getTestCases()) {

                if (tc == null) {
                    continue;
                }

                if (
                        tc.getOrderIndex() != null
                                && !orderIndexes.add(
                                tc.getOrderIndex()
                        )
                ) {

                    throw new IllegalArgumentException(
                            "Duplicate test case order index: "
                                    + tc.getOrderIndex()
                    );
                }

                TestCase testCase =
                        TestCase.builder()
                                .problem(saved)
                                .input(tc.getInput())
                                .expectedOutput(
                                        tc.getExpectedOutput()
                                )
                                .hidden(tc.getHidden())
                                .timeLimit(tc.getTimeLimit())
                                .memoryLimit(tc.getMemoryLimit())
                                .explanation(tc.getExplanation())
                                .orderIndex(tc.getOrderIndex())
                                .build();

                testCaseRepository.save(testCase);
            }

            testCaseRepository.flush();
        }

        return saved;
    }


    // =========================================================
    // VALIDATE NEW PROBLEM
    // =========================================================

    private void validateNewProblem(
            ProblemRequest request
    ) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "New problem is required."
            );
        }

        if (
                request.getTitle() == null
                        || request.getTitle().isBlank()
        ) {
            throw new IllegalArgumentException(
                    "Problem title is required."
            );
        }

        if (
                request.getDescription() == null
                        || request.getDescription().isBlank()
        ) {
            throw new IllegalArgumentException(
                    "Problem description is required."
            );
        }

        if (request.getDifficulty() == null) {
            throw new IllegalArgumentException(
                    "Problem difficulty is required."
            );
        }

        if (
                request.getTopic() == null
                        || request.getTopic().isBlank()
        ) {
            throw new IllegalArgumentException(
                    "Problem topic is required."
            );
        }

        if (
                request.getTags() == null
                        || request.getTags().isBlank()
        ) {
            throw new IllegalArgumentException(
                    "Problem tags are required."
            );
        }

        if (
                request.getApproach() == null
                        || request.getApproach().isBlank()
        ) {
            throw new IllegalArgumentException(
                    "Problem approach is required."
            );
        }

        if (
                request.getInputFormat() == null
                        || request.getInputFormat().isBlank()
        ) {
            throw new IllegalArgumentException(
                    "Input format is required."
            );
        }

        if (
                request.getOutputFormat() == null
                        || request.getOutputFormat().isBlank()
        ) {
            throw new IllegalArgumentException(
                    "Output format is required."
            );
        }

        if (
                request.getConstraints() == null
                        || request.getConstraints().isBlank()
        ) {
            throw new IllegalArgumentException(
                    "Constraints are required."
            );
        }

        if (
                request.getSampleInput() == null
                        || request.getSampleInput().isBlank()
        ) {
            throw new IllegalArgumentException(
                    "Sample input is required."
            );
        }

        if (
                request.getSampleOutput() == null
                        || request.getSampleOutput().isBlank()
        ) {
            throw new IllegalArgumentException(
                    "Sample output is required."
            );
        }

        if (
                request.getTestCases() == null
                        || request.getTestCases().isEmpty()
        ) {
            throw new IllegalArgumentException(
                    "At least one test case is required."
            );
        }
    }


    // =========================================================
    // VALIDATE CONTEST REQUEST
    // =========================================================

    private void validateRequest(
            AdminContestManagementRequest request
    ) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Contest request is required."
            );
        }

        request.validate();
    }


    // =========================================================
    // FIND CONTEST
    // =========================================================

    private Contest findContest(
            Long contestId
    ) {

        if (contestId == null || contestId <= 0) {

            throw new IllegalArgumentException(
                    "Contest ID is required."
            );
        }

        return contestRepository.findById(contestId)
                .orElseThrow(
                        () -> new ResourceNotFoundException(
                                "Contest not found with id: "
                                        + contestId
                        )
                );
    }


    // =========================================================
    // CONTEST STATUS
    // =========================================================

    private ContestStatus getContestStatus(
            Contest contest
    ) {

        LocalDateTime now =
                LocalDateTime.now();

        if (now.isBefore(contest.getStartTime())) {
            return ContestStatus.UPCOMING;
        }

        if (now.isBefore(contest.getEndTime())) {
            return ContestStatus.LIVE;
        }

        return ContestStatus.COMPLETED;
    }


    // =========================================================
    // MAP RESPONSE
    // =========================================================

    private AdminContestManagementResponse mapResponse(
            Contest contest
    ) {

        List<
                AdminContestManagementResponse
                        .ManagedContestProblemResponse
                > problems =

                contest.getProblems()
                        .stream()
                        .sorted(
                                Comparator.comparing(
                                        ContestProblem::getOrderIndex
                                )
                        )
                        .map(
                                cp -> {

                                    Problem problem =
                                            cp.getProblem();

                                    return AdminContestManagementResponse
                                            .ManagedContestProblemResponse
                                            .builder()
                                            .contestProblemId(
                                                    cp.getId()
                                            )
                                            .problemId(
                                                    problem.getId()
                                            )
                                            .title(
                                                    problem.getTitle()
                                            )
                                            .difficulty(
                                                    problem.getDifficulty() == null
                                                            ? null
                                                            : problem.getDifficulty()
                                                            .name()
                                            )
                                            .topic(
                                                    problem.getTopic()
                                            )
                                            .orderIndex(
                                                    cp.getOrderIndex()
                                            )
                                            .points(
                                                    cp.getPoints()
                                            )
                                            .newlyCreated(false)
                                            .build();
                                }
                        )
                        .toList();

        int participantCount =
                contest.getParticipants() == null
                        ? 0
                        : contest.getParticipants().size();

        return AdminContestManagementResponse.builder()
                .contestId(contest.getId())
                .title(contest.getTitle())
                .description(contest.getDescription())
                .startTime(contest.getStartTime())
                .endTime(contest.getEndTime())
                .status(getContestStatus(contest))
                .createdById(
                        contest.getCreatedBy() == null
                                ? null
                                : contest.getCreatedBy().getId()
                )
                .createdByUsername(
                        contest.getCreatedBy() == null
                                ? null
                                : contest.getCreatedBy()
                                .getUsername()
                )
                .problemCount(problems.size())
                .participantCount(participantCount)
                .problems(problems)
                .build();
    }


    // =========================================================
    // ADMIN CHECK
    // =========================================================

    private void validateAdmin() {

        User user =
                getAuthenticatedUser();

        if (
                user.getRole() == null
                        || !"ADMIN".equalsIgnoreCase(
                        user.getRole().name()
                )
        ) {

            throw new SecurityException(
                    "Only administrators can manage contests."
            );
        }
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
                .findByUsername(identity)
                .orElseGet(
                        () -> userRepository
                                .findByEmail(identity)
                                .orElseThrow(
                                        () -> new ResourceNotFoundException(
                                                "Current user not found."
                                        )
                                )
                );
    }
}