package com.codingchallenge.repository;

import com.codingchallenge.dto.response.ProblemSubmissionStats;
import com.codingchallenge.entity.Problem;
import com.codingchallenge.enums.Difficulty;
import com.codingchallenge.enums.SubmissionStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProblemRepository
        extends JpaRepository<Problem, Long> {

    // =========================================================
    // SEARCH / FILTER
    // =========================================================

    List<Problem> findByTitleContainingIgnoreCase(
            String keyword
    );

    List<Problem> findByDifficulty(
            Difficulty difficulty
    );

    List<Problem> findByTopicIgnoreCase(
            String topic
    );

    List<Problem> findByTopicContainingIgnoreCase(
            String topic
    );

    List<Problem> findByTagsContainingIgnoreCase(
            String tag
    );

    // =========================================================
    // PAGINATED PROBLEM BROWSER
    // =========================================================

    @Query(
            value = """
                    SELECT p
                    FROM Problem p
                    WHERE
                        LOWER(p.title) LIKE
                            LOWER(
                                CONCAT(
                                    '%',
                                    COALESCE(:keyword, ''),
                                    '%'
                                )
                            )

                    AND
                        (
                            :difficulty IS NULL
                            OR p.difficulty = :difficulty
                        )

                    AND
                        LOWER(COALESCE(p.topic, '')) LIKE
                            LOWER(
                                CONCAT(
                                    '%',
                                    COALESCE(:topic, ''),
                                    '%'
                                )
                            )

                    AND
                        (
                            :status = 'ALL'

                            OR

                            (
                                :status = 'SOLVED'
                                AND :currentUserId IS NOT NULL
                                AND EXISTS (
                                    SELECT s1.id
                                    FROM Submission s1
                                    WHERE s1.problem.id = p.id
                                      AND s1.user.id = :currentUserId
                                      AND s1.status = :acceptedStatus
                                )
                            )

                            OR

                            (
                                :status = 'UNSOLVED'
                                AND
                                (
                                    :currentUserId IS NULL
                                    OR NOT EXISTS (
                                        SELECT s2.id
                                        FROM Submission s2
                                        WHERE s2.problem.id = p.id
                                          AND s2.user.id = :currentUserId
                                          AND s2.status = :acceptedStatus
                                    )
                                )
                            )

                            OR

                            (
                                :status = 'ATTEMPTED'
                                AND :currentUserId IS NOT NULL
                                AND EXISTS (
                                    SELECT s3.id
                                    FROM Submission s3
                                    WHERE s3.problem.id = p.id
                                      AND s3.user.id = :currentUserId
                                )
                            )

                            OR

                            (
                                :status = 'UNATTEMPTED'
                                AND
                                (
                                    :currentUserId IS NULL
                                    OR NOT EXISTS (
                                        SELECT s4.id
                                        FROM Submission s4
                                        WHERE s4.problem.id = p.id
                                          AND s4.user.id = :currentUserId
                                    )
                                )
                            )
                        )
                    """,

            countQuery = """
                    SELECT COUNT(p)
                    FROM Problem p
                    WHERE
                        LOWER(p.title) LIKE
                            LOWER(
                                CONCAT(
                                    '%',
                                    COALESCE(:keyword, ''),
                                    '%'
                                )
                            )

                    AND
                        (
                            :difficulty IS NULL
                            OR p.difficulty = :difficulty
                        )

                    AND
                        LOWER(COALESCE(p.topic, '')) LIKE
                            LOWER(
                                CONCAT(
                                    '%',
                                    COALESCE(:topic, ''),
                                    '%'
                                )
                            )

                    AND
                        (
                            :status = 'ALL'

                            OR

                            (
                                :status = 'SOLVED'
                                AND :currentUserId IS NOT NULL
                                AND EXISTS (
                                    SELECT s1.id
                                    FROM Submission s1
                                    WHERE s1.problem.id = p.id
                                      AND s1.user.id = :currentUserId
                                      AND s1.status = :acceptedStatus
                                )
                            )

                            OR

                            (
                                :status = 'UNSOLVED'
                                AND
                                (
                                    :currentUserId IS NULL
                                    OR NOT EXISTS (
                                        SELECT s2.id
                                        FROM Submission s2
                                        WHERE s2.problem.id = p.id
                                          AND s2.user.id = :currentUserId
                                          AND s2.status = :acceptedStatus
                                    )
                                )
                            )

                            OR

                            (
                                :status = 'ATTEMPTED'
                                AND :currentUserId IS NOT NULL
                                AND EXISTS (
                                    SELECT s3.id
                                    FROM Submission s3
                                    WHERE s3.problem.id = p.id
                                      AND s3.user.id = :currentUserId
                                )
                            )

                            OR

                            (
                                :status = 'UNATTEMPTED'
                                AND
                                (
                                    :currentUserId IS NULL
                                    OR NOT EXISTS (
                                        SELECT s4.id
                                        FROM Submission s4
                                        WHERE s4.problem.id = p.id
                                          AND s4.user.id = :currentUserId
                                    )
                                )
                            )
                        )
                    """
    )
    Page<Problem> browseProblems(
            @Param("keyword")
            String keyword,

            @Param("difficulty")
            Difficulty difficulty,

            @Param("topic")
            String topic,

            @Param("status")
            String status,

            @Param("currentUserId")
            Long currentUserId,

            @Param("acceptedStatus")
            SubmissionStatus acceptedStatus,

            Pageable pageable
    );

    // =========================================================
    // SUBMISSION STATISTICS
    // =========================================================

    @Query("""
            SELECT new com.codingchallenge.dto.response.ProblemSubmissionStats(
                p.id,
                COUNT(s.id),
                COALESCE(
                    SUM(
                        CASE
                            WHEN s.status = :acceptedStatus
                            THEN 1
                            ELSE 0
                        END
                    ),
                    0
                )
            )
            FROM Problem p
            LEFT JOIN Submission s
                ON s.problem.id = p.id
            WHERE p.id IN :problemIds
            GROUP BY p.id
            """)
    List<ProblemSubmissionStats> findSubmissionStatsForProblems(
            @Param("problemIds")
            List<Long> problemIds,

            @Param("acceptedStatus")
            SubmissionStatus acceptedStatus
    );

    // =========================================================
    // SOLVED PROBLEMS
    // =========================================================

    @Query("""
            SELECT DISTINCT s.problem.id
            FROM Submission s
            WHERE s.user.id = :userId
              AND s.problem.id IN :problemIds
              AND s.status = :status
            """)
    List<Long> findSolvedProblemIds(
            @Param("userId")
            Long userId,

            @Param("problemIds")
            List<Long> problemIds,

            @Param("status")
            SubmissionStatus status
    );
}