package com.codingchallenge.repository;

import com.codingchallenge.entity.Problem;
import com.codingchallenge.entity.ProblemUnlock;
import com.codingchallenge.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProblemUnlockRepository
        extends JpaRepository<ProblemUnlock, Long> {

    // =========================================================
    // GET ALL UNLOCKED CONTENT FOR A USER + PROBLEM
    // =========================================================

    List<ProblemUnlock> findByUserAndProblem(
            User user,
            Problem problem
    );

    // =========================================================
    // CHECK SPECIFIC UNLOCK
    //
    // HINT:
    // contentType = "HINT"
    // contentIndex = 0, 1, 2...
    //
    // EDITORIAL:
    // contentType = "EDITORIAL"
    // contentIndex = 0
    // =========================================================

    Optional<ProblemUnlock>
    findByUserAndProblemAndContentTypeAndContentIndex(
            User user,
            Problem problem,
            String contentType,
            Integer contentIndex
    );

    // =========================================================
    // GET USER UNLOCKS
    // =========================================================

    List<ProblemUnlock> findByUser(
            User user
    );

    // =========================================================
    // GET PROBLEM UNLOCKS
    // =========================================================

    List<ProblemUnlock> findByProblem(
            Problem problem
    );

    // =========================================================
    // CHECK WHETHER AN UNLOCK EXISTS
    // =========================================================

    boolean existsByUserAndProblemAndContentTypeAndContentIndex(
            User user,
            Problem problem,
            String contentType,
            Integer contentIndex
    );
}