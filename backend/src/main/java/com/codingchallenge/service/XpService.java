package com.codingchallenge.service;

import com.codingchallenge.dto.response.UnlockResponse;
import com.codingchallenge.dto.response.XpResponse;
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

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

@Service
@RequiredArgsConstructor
public class XpService {

    // =========================================================
    // COSTS
    // =========================================================

    private static final int HINT_COST = 2;

    private static final int EDITORIAL_COST = 10;

    private static final int DEFAULT_XP = 200;

    private static final int DEFAULT_EDITORIAL_UNLOCK_ATTEMPTS = 3;


    // =========================================================
    // REPOSITORIES
    // =========================================================

    private final UserRepository userRepository;

    private final ProblemRepository problemRepository;

    private final ProblemUnlockRepository problemUnlockRepository;

    private final SubmissionRepository submissionRepository;


    // =========================================================
    // CURRENT USER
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
    // GET CURRENT XP
    // =========================================================

    @Transactional(readOnly = true)
    public XpResponse getCurrentXp() {

        User user = getCurrentUser();

        return new XpResponse(
                getXp(user)
        );
    }


    // =========================================================
    // GET UNLOCKED CONTENT FOR A PROBLEM
    // =========================================================

    @Transactional(readOnly = true)
    public List<ProblemUnlock> getProblemUnlocks(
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

        return problemUnlockRepository
                .findByUserAndProblem(
                        user,
                        problem
                );
    }


    // =========================================================
    // UNLOCK ONE HINT
    //
    // EACH HINT = 2 XP
    //
    // hintIndex:
    // 0 = Hint 1
    // 1 = Hint 2
    // 2 = Hint 3
    // =========================================================

    @Transactional
    public UnlockResponse unlockHint(
            Long problemId,
            Integer hintIndex
    ) {

        // -----------------------------------------------------
        // VALIDATE INDEX
        // -----------------------------------------------------

        if (hintIndex == null ||
                hintIndex < 0) {

            throw new IllegalArgumentException(
                    "Invalid hint index."
            );
        }


        // -----------------------------------------------------
        // CURRENT USER
        // -----------------------------------------------------

        User user = getCurrentUser();


        // -----------------------------------------------------
        // GET PROBLEM
        // -----------------------------------------------------

        Problem problem =
                problemRepository
                        .findById(problemId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Problem not found."
                                )
                        );


        // -----------------------------------------------------
        // GET SPECIFIC HINT
        // -----------------------------------------------------

        String hint =
                getHint(
                        problem,
                        hintIndex
                );


        // -----------------------------------------------------
        // CHECK IF ALREADY UNLOCKED
        // -----------------------------------------------------

        var existing =
                problemUnlockRepository
                        .findByUserAndProblemAndContentTypeAndContentIndex(
                                user,
                                problem,
                                "HINT",
                                hintIndex
                        );

        if (existing.isPresent()) {

            return new UnlockResponse(
                    "HINT",
                    hintIndex,
                    hint,
                    getXp(user),
                    "Hint already unlocked."
            );
        }


        // -----------------------------------------------------
        // CHECK XP
        // -----------------------------------------------------

        int currentXp =
                getXp(user);

        if (currentXp < HINT_COST) {

            throw new IllegalArgumentException(
                    "Not enough XP. You need "
                            + HINT_COST
                            + " XP to unlock this hint."
            );
        }


        // -----------------------------------------------------
        // DEDUCT XP
        // -----------------------------------------------------

        user.setXp(
                currentXp - HINT_COST
        );

        userRepository.save(user);


        // -----------------------------------------------------
        // SAVE PERMANENT UNLOCK
        // -----------------------------------------------------

        ProblemUnlock unlock =
                ProblemUnlock.builder()
                        .user(user)
                        .problem(problem)
                        .contentType("HINT")
                        .contentIndex(hintIndex)
                        .unlockedAt(
                                LocalDateTime.now()
                        )
                        .build();

        problemUnlockRepository.save(unlock);


        // -----------------------------------------------------
        // RETURN RESPONSE
        // -----------------------------------------------------

        return new UnlockResponse(
                "HINT",
                hintIndex,
                hint,
                user.getXp(),
                "Hint unlocked for "
                        + HINT_COST
                        + " XP."
        );
    }


    // =========================================================
    // UNLOCK EDITORIAL
    //
    // REQUIREMENT:
    //
    // Editorial can be unlocked only after the user has
    // reached the configured number of FAILED attempts.
    //
    // Example:
    //
    // editorialUnlockAttempts = 3
    //
    // Failed attempts:
    // WRONG_ANSWER
    // TIME_LIMIT_EXCEEDED
    // MEMORY_LIMIT_EXCEEDED
    // RUNTIME_ERROR
    // COMPILATION_ERROR
    //
    // Once failed attempts >= 3:
    //
    // User can spend 10 XP to unlock editorial.
    // =========================================================

    @Transactional
    public UnlockResponse unlockEditorial(
            Long problemId
    ) {

        // -----------------------------------------------------
        // CURRENT USER
        // -----------------------------------------------------

        User user = getCurrentUser();


        // -----------------------------------------------------
        // GET PROBLEM
        // -----------------------------------------------------

        Problem problem =
                problemRepository
                        .findById(problemId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Problem not found."
                                )
                        );


        // -----------------------------------------------------
        // CHECK EDITORIAL EXISTS
        // -----------------------------------------------------

        if (problem.getEditorial() == null ||
                problem.getEditorial()
                        .trim()
                        .isEmpty()) {

            throw new IllegalArgumentException(
                    "Editorial is not available for this problem."
            );
        }


        // -----------------------------------------------------
        // CHECK IF ALREADY UNLOCKED
        // -----------------------------------------------------

        var existing =
                problemUnlockRepository
                        .findByUserAndProblemAndContentTypeAndContentIndex(
                                user,
                                problem,
                                "EDITORIAL",
                                0
                        );

        if (existing.isPresent()) {

            return new UnlockResponse(
                    "EDITORIAL",
                    0,
                    problem.getEditorial(),
                    getXp(user),
                    "Editorial already unlocked."
            );
        }


        // =====================================================
        // COUNT FAILED ATTEMPTS
        // =====================================================

        long failedAttempts =
                countFailedAttempts(
                        user,
                        problem
                );


        // =====================================================
        // GET CONFIGURED REQUIRED ATTEMPTS
        // =====================================================

        Integer requiredAttempts =
                problem.getEditorialUnlockAttempts();


        if (requiredAttempts == null ||
                requiredAttempts < 1) {

            requiredAttempts =
                    DEFAULT_EDITORIAL_UNLOCK_ATTEMPTS;
        }


        // =====================================================
        // CHECK FAILED ATTEMPT REQUIREMENT
        // =====================================================

        if (failedAttempts < requiredAttempts) {

            long remaining =
                    requiredAttempts -
                            failedAttempts;

            throw new IllegalArgumentException(
                    "Editorial is locked. "
                            +
                            "You need at least "
                            +
                            requiredAttempts
                            +
                            " failed attempts. "
                            +
                            "Current failed attempts: "
                            +
                            failedAttempts
                            +
                            ". "
                            +
                            "Remaining: "
                            +
                            remaining
                            +
                            "."
            );
        }


        // =====================================================
        // CHECK XP
        // =====================================================

        int currentXp =
                getXp(user);

        if (currentXp < EDITORIAL_COST) {

            throw new IllegalArgumentException(
                    "Not enough XP. You need "
                            + EDITORIAL_COST
                            + " XP to unlock the editorial."
            );
        }


        // =====================================================
        // DEDUCT EDITORIAL XP
        // =====================================================

        user.setXp(
                currentXp - EDITORIAL_COST
        );

        userRepository.save(user);


        // =====================================================
        // SAVE PERMANENT EDITORIAL UNLOCK
        // =====================================================

        ProblemUnlock unlock =
                ProblemUnlock.builder()
                        .user(user)
                        .problem(problem)
                        .contentType("EDITORIAL")
                        .contentIndex(0)
                        .unlockedAt(
                                LocalDateTime.now()
                        )
                        .build();

        problemUnlockRepository.save(unlock);


        // =====================================================
        // RETURN RESPONSE
        // =====================================================

        return new UnlockResponse(
                "EDITORIAL",
                0,
                problem.getEditorial(),
                user.getXp(),
                "Editorial unlocked for "
                        + EDITORIAL_COST
                        + " XP."
        );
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


        return submissions
                .stream()
                .filter(
                        submission ->
                                submission != null
                                        &&
                                        isFailedStatus(
                                                submission.getStatus()
                                        )
                )
                .count();
    }


    // =========================================================
    // CHECK FAILED STATUS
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
    // GET SPECIFIC HINT
    // =========================================================

    private String getHint(
            Problem problem,
            Integer hintIndex
    ) {

        if (problem.getHints() == null ||
                problem.getHints()
                        .trim()
                        .isEmpty()) {

            throw new IllegalArgumentException(
                    "No hints are available for this problem."
            );
        }


        List<String> hints =
                Arrays.stream(
                                problem.getHints()
                                        .split("\\r?\\n")
                        )
                        .map(String::trim)
                        .filter(
                                value ->
                                        !value.isEmpty()
                        )
                        .toList();


        if (hintIndex >= hints.size()) {

            throw new IllegalArgumentException(
                    "Hint not found."
            );
        }


        return hints.get(hintIndex);
    }


    // =========================================================
    // XP HELPER
    // =========================================================

    private int getXp(
            User user
    ) {

        if (user.getXp() == null) {

            user.setXp(
                    DEFAULT_XP
            );

            userRepository.save(user);
        }

        return user.getXp();
    }
}