package com.codingchallenge.repository;

import com.codingchallenge.entity.ContestSubmission;
import com.codingchallenge.enums.SubmissionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ContestSubmissionRepository
        extends JpaRepository<ContestSubmission, Long> {

    // =========================================================
    // USER + CONTEST
    // =========================================================

    List<ContestSubmission>
    findByContestIdAndUserIdOrderBySubmittedAtDesc(
            Long contestId,
            Long userId
    );

    // =========================================================
    // USER + CONTEST + PROBLEM
    // =========================================================

    List<ContestSubmission>
    findByContestIdAndUserIdAndProblemIdOrderBySubmittedAtDesc(
            Long contestId,
            Long userId,
            Long problemId
    );

    // =========================================================
    // PARTICIPANT
    // =========================================================

    List<ContestSubmission>
    findByParticipantIdOrderBySubmittedAtDesc(
            Long participantId
    );

    // =========================================================
    // OWNER-ONLY SUBMISSION ACCESS
    // =========================================================

    Optional<ContestSubmission>
    findByIdAndUserId(
            Long id,
            Long userId
    );

    // =========================================================
    // COUNT USER SUBMISSIONS
    // =========================================================

    long countByContestIdAndUserId(
            Long contestId,
            Long userId
    );

    // =========================================================
    // COUNT USER + PROBLEM SUBMISSIONS
    // =========================================================

    long countByContestIdAndUserIdAndProblemId(
            Long contestId,
            Long userId,
            Long problemId
    );

    // =========================================================
    // ACCEPTED CHECK
    // =========================================================

    boolean existsByContestIdAndUserIdAndProblemIdAndStatus(
            Long contestId,
            Long userId,
            Long problemId,
            SubmissionStatus status
    );

    // =========================================================
    // CONTEST SUBMISSIONS
    // =========================================================

    List<ContestSubmission>
    findByContestIdOrderBySubmittedAtAsc(
            Long contestId
    );

    // =========================================================
    // CONTEST + PROBLEM
    // =========================================================

    List<ContestSubmission>
    findByContestIdAndProblemIdOrderBySubmittedAtAsc(
            Long contestId,
            Long problemId
    );

    // =========================================================
    // PARTICIPANT + PROBLEM
    // =========================================================

    List<ContestSubmission>
    findByParticipantIdAndProblemIdOrderBySubmittedAtDesc(
            Long participantId,
            Long problemId
    );

    // =========================================================
    // ACCEPTED SUBMISSION
    // =========================================================

    Optional<ContestSubmission>
    findFirstByContestIdAndUserIdAndProblemIdAndStatusOrderBySubmittedAtAsc(
            Long contestId,
            Long userId,
            Long problemId,
            SubmissionStatus status
    );
}