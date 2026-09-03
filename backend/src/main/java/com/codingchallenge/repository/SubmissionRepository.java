package com.codingchallenge.repository;

import com.codingchallenge.entity.Problem;
import com.codingchallenge.entity.Submission;
import com.codingchallenge.entity.User;
import com.codingchallenge.enums.Difficulty;
import com.codingchallenge.enums.SubmissionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface SubmissionRepository
        extends JpaRepository<Submission, Long> {

    // =========================================================
    // SUBMISSIONS BY USER
    // =========================================================

    List<Submission> findByUserId(
            Long userId
    );


    // =========================================================
    // SUBMISSIONS BY PROBLEM
    // =========================================================

    List<Submission> findByProblemId(
            Long problemId
    );


    // =========================================================
    // USER + PROBLEM
    // =========================================================

    List<Submission> findByUserAndProblem(
            User user,
            Problem problem
    );

    List<Submission> findByUserIdAndProblemId(
            Long userId,
            Long problemId
    );


    // =========================================================
    // USER + PROBLEM + STATUS
    // =========================================================

    List<Submission> findByUserIdAndProblemIdAndStatus(
            Long userId,
            Long problemId,
            SubmissionStatus status
    );

    boolean existsByUserIdAndProblemIdAndStatus(
            Long userId,
            Long problemId,
            SubmissionStatus status
    );


    // =========================================================
    // USER + STATUS
    // =========================================================

    List<Submission> findByUserIdAndStatus(
            Long userId,
            SubmissionStatus status
    );


    // =========================================================
    // PROBLEM + STATUS
    // =========================================================

    List<Submission> findByProblemIdAndStatus(
            Long problemId,
            SubmissionStatus status
    );


    // =========================================================
    // SUBMISSIONS AFTER TIME
    // =========================================================

    List<Submission> findBySubmittedAtAfter(
            LocalDateTime submittedAt
    );


    // =========================================================
    // USER SUBMISSIONS AFTER TIME
    // =========================================================

    List<Submission> findByUserIdAndSubmittedAtAfter(
            Long userId,
            LocalDateTime submittedAt
    );


    // =========================================================
    // RATE LIMITING
    // =========================================================

    long countByUserIdAndProblemIdAndSubmittedAtAfter(
            Long userId,
            Long problemId,
            LocalDateTime submittedAt
    );


    // =========================================================
    // USER + PROBLEM + STATUS COUNT
    // =========================================================

    long countByUserIdAndProblemIdAndStatusNot(
            Long userId,
            Long problemId,
            SubmissionStatus status
    );


    // =========================================================
    // USER + STATUS COUNT
    // =========================================================

    long countByUserIdAndStatus(
            Long userId,
            SubmissionStatus status
    );


    // =========================================================
    // PROBLEM + STATUS COUNT
    // =========================================================

    long countByProblemId(
            Long problemId
    );

    long countByProblemIdAndStatus(
            Long problemId,
            SubmissionStatus status
    );


    // =========================================================
    // PROGRESS DASHBOARD
    // =========================================================

    @Query("""
            SELECT COUNT(DISTINCT s.problem.id)
            FROM Submission s
            WHERE s.user.id = :userId
            """)
    long countDistinctAttemptedProblems(
            @Param("userId") Long userId
    );


    @Query("""
            SELECT COUNT(DISTINCT s.problem.id)
            FROM Submission s
            WHERE s.user.id = :userId
              AND s.status = :status
            """)
    long countDistinctSolvedProblems(
            @Param("userId") Long userId,
            @Param("status") SubmissionStatus status
    );


    @Query("""
            SELECT COUNT(DISTINCT s.problem.id)
            FROM Submission s
            WHERE s.user.id = :userId
              AND s.status = :status
              AND s.problem.difficulty = :difficulty
            """)
    long countDistinctSolvedProblemsByDifficulty(
            @Param("userId") Long userId,
            @Param("status") SubmissionStatus status,
            @Param("difficulty") Difficulty difficulty
    );


    long countByUserId(
            Long userId
    );


    List<Submission> findTop10ByUserIdOrderBySubmittedAtDesc(
            Long userId
    );


    // =========================================================
    // PROBLEM BROWSER - ATTEMPTED
    // =========================================================

    @Query("""
            SELECT DISTINCT s.problem.id
            FROM Submission s
            WHERE s.user.id = :userId
              AND s.problem.id IN :problemIds
            """)
    List<Long> findAttemptedProblemIds(
            @Param("userId") Long userId,
            @Param("problemIds") List<Long> problemIds
    );
}