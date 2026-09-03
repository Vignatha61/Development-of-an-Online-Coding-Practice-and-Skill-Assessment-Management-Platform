package com.codingchallenge.service;

import com.codingchallenge.dto.response.ProblemHelpResponse;
import com.codingchallenge.entity.Problem;
import com.codingchallenge.entity.ProblemUnlock;
import com.codingchallenge.entity.Submission;
import com.codingchallenge.entity.User;
import com.codingchallenge.enums.SubmissionStatus;
import com.codingchallenge.repository.ProblemRepository;
import com.codingchallenge.repository.ProblemUnlockRepository;
import com.codingchallenge.repository.SubmissionRepository;
import com.codingchallenge.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProblemHelpServiceImpl
        implements ProblemHelpService {

    private static final int HINT_COST = 2;

    private static final int EDITORIAL_COST = 10;

    private final ProblemRepository problemRepository;

    private final ProblemUnlockRepository problemUnlockRepository;

    private final SubmissionRepository submissionRepository;

    private final UserRepository userRepository;


    // =========================================================
    // GET CURRENT USER
    // =========================================================

    private User getCurrentUser() {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        if (authentication == null ||
                !authentication.isAuthenticated()) {

            throw new RuntimeException(
                    "User is not authenticated."
            );
        }

        String username =
                authentication.getName();

        return userRepository
                .findByUsername(username)
                .orElseGet(() ->
                        userRepository
                                .findByEmail(username)
                                .orElseThrow(() ->
                                        new RuntimeException(
                                                "Current user not found."
                                        )
                                )
                );
    }


    // =========================================================
    // GET HELP
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public ProblemHelpResponse getHelp(
            Long problemId
    ) {

        User user = getCurrentUser();

        Problem problem =
                problemRepository
                        .findById(problemId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Problem not found."
                                )
                        );


        // -----------------------------------------------------
        // GET HINTS
        // -----------------------------------------------------

        List<String> hintList =
                parseHints(problem.getHints());

        List<ProblemUnlock> unlocks =
                problemUnlockRepository
                        .findByUserAndProblem(
                                user,
                                problem
                        );


        List<ProblemHelpResponse.HintResponse>
                hintResponses =
                new ArrayList<>();

        int unlockedHintCount = 0;


        for (
                int index = 0;
                index < hintList.size();
                index++
        ) {

            final int currentIndex = index;

            boolean unlocked =
                    unlocks.stream()
                            .anyMatch(unlock ->
                                    "HINT".equalsIgnoreCase(
                                            unlock.getContentType()
                                    )
                                            &&
                                            unlock.getContentIndex()
                                                    != null
                                            &&
                                            unlock.getContentIndex()
                                                    .equals(currentIndex)
                            );

            if (unlocked) {
                unlockedHintCount++;
            }

            hintResponses.add(
                    ProblemHelpResponse.HintResponse
                            .builder()
                            .index(index)
                            .unlocked(unlocked)
                            .content(
                                    unlocked
                                            ? hintList.get(index)
                                            : null
                            )
                            .cost(HINT_COST)
                            .build()
            );
        }


        // -----------------------------------------------------
        // EDITORIAL
        // -----------------------------------------------------

        boolean editorialAvailable =
                problem.getEditorial() != null
                        &&
                        !problem.getEditorial()
                                .trim()
                                .isEmpty();


        boolean editorialUnlocked =
                unlocks.stream()
                        .anyMatch(unlock ->
                                "EDITORIAL"
                                        .equalsIgnoreCase(
                                                unlock.getContentType()
                                        )
                        );


        // -----------------------------------------------------
        // FAILED ATTEMPTS
        // -----------------------------------------------------

        long failedAttempts =
                countFailedAttempts(
                        user,
                        problem
                );


        Integer unlockAfter =
                problem.getEditorialUnlockAttempts();

        if (unlockAfter == null ||
                unlockAfter < 1) {

            unlockAfter = 3;
        }


        boolean editorialEligible =
                editorialAvailable
                        &&
                        (
                                editorialUnlocked
                                        ||
                                        failedAttempts >= unlockAfter
                        );


        // -----------------------------------------------------
        // CURRENT XP
        // -----------------------------------------------------

        Integer currentXp =
                user.getXp();

        if (currentXp == null) {
            currentXp = 0;
        }


        // -----------------------------------------------------
        // RESPONSE
        // -----------------------------------------------------

        return ProblemHelpResponse
                .builder()
                .problemId(problem.getId())
                .title(problem.getTitle())

                .hints(hintResponses)

                .totalHints(hintList.size())

                .unlockedHints(
                        unlockedHintCount
                )

                .editorialAvailable(
                        editorialAvailable
                )

                .editorialUnlocked(
                        editorialUnlocked
                )

                .editorial(
                        editorialUnlocked
                                ? problem.getEditorial()
                                : null
                )

                .failedAttempts(
                        failedAttempts
                )

                .editorialUnlockAttempts(
                        unlockAfter
                )

                .editorialEligible(
                        editorialEligible
                )

                .currentXp(
                        currentXp
                )

                .hintCost(
                        HINT_COST
                )

                .editorialCost(
                        EDITORIAL_COST
                )

                .build();
    }


    // =========================================================
    // COUNT FAILED ATTEMPTS
    // =========================================================

    private long countFailedAttempts(
            User user,
            Problem problem
    ) {

        List<Submission> submissions =
                submissionRepository
                        .findByUserAndProblem(
                                user,
                                problem
                        );

        if (submissions == null ||
                submissions.isEmpty()) {

            return 0;
        }


        return submissions.stream()
                .filter(submission ->
                        submission != null
                                &&
                                isFailedStatus(
                                        submission.getStatus()
                                )
                )
                .count();
    }


    // =========================================================
    // FAILED STATUS
    // =========================================================

    private boolean isFailedStatus(
            SubmissionStatus status
    ) {

        if (status == null) {
            return false;
        }

        return status ==
                SubmissionStatus.WRONG_ANSWER

                ||

                status ==
                        SubmissionStatus.TIME_LIMIT_EXCEEDED

                ||

                status ==
                        SubmissionStatus.MEMORY_LIMIT_EXCEEDED

                ||

                status ==
                        SubmissionStatus.RUNTIME_ERROR

                ||

                status ==
                        SubmissionStatus.COMPILATION_ERROR;
    }


    // =========================================================
    // PARSE HINTS
    // =========================================================

    private List<String> parseHints(
            String rawHints
    ) {

        if (rawHints == null ||
                rawHints.trim().isEmpty()) {

            return Collections.emptyList();
        }

        return Arrays.stream(
                        rawHints.split("\\r?\\n")
                )
                .map(String::trim)
                .filter(
                        value ->
                                !value.isEmpty()
                )
                .toList();
    }
}