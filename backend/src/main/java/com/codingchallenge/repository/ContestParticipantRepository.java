package com.codingchallenge.repository;

import com.codingchallenge.entity.ContestParticipant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ContestParticipantRepository
        extends JpaRepository<ContestParticipant, Long> {

    // =========================================================
    // FIND PARTICIPANT
    // =========================================================

    Optional<ContestParticipant>
    findByContestIdAndUserId(
            Long contestId,
            Long userId
    );

    // =========================================================
    // CHECK REGISTRATION
    // =========================================================

    boolean existsByContestIdAndUserId(
            Long contestId,
            Long userId
    );

    // =========================================================
    // CONTEST LEADERBOARD
    // =========================================================

    List<ContestParticipant>
    findByContestIdOrderByScoreDescJoinedAtAsc(
            Long contestId
    );

    // =========================================================
    // PARTICIPANT COUNT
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