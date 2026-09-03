package com.codingchallenge.repository;

import com.codingchallenge.entity.ContestProblem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ContestProblemRepository
        extends JpaRepository<ContestProblem, Long> {

    // =========================================================
    // GET CONTEST PROBLEMS
    // =========================================================

    List<ContestProblem>
    findByContestIdOrderByOrderIndexAsc(
            Long contestId
    );

    // =========================================================
    // CHECK MEMBERSHIP
    // =========================================================

    boolean existsByContestIdAndProblemId(
            Long contestId,
            Long problemId
    );

    // =========================================================
    // COUNT
    // =========================================================

    long countByContestId(
            Long contestId
    );

    // =========================================================
    // ADMIN DELETE
    // =========================================================

    void deleteByContestId(
            Long contestId
    );
}