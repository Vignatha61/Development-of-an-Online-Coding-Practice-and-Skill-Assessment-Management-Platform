package com.codingchallenge.repository;

import com.codingchallenge.entity.SubmissionResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SubmissionResultRepository
        extends JpaRepository<SubmissionResult, Long> {

    // =========================================================
    // GET ALL RESULTS FOR ONE SUBMISSION
    // =========================================================

    List<SubmissionResult> findBySubmissionId(
            Long submissionId
    );

    // =========================================================
    // GET RESULTS FOR ONE SUBMISSION
    // ORDERED BY TEST CASE ORDER
    // =========================================================

    List<SubmissionResult>
    findBySubmissionIdOrderByTestCaseOrderIndexAsc(
            Long submissionId
    );

    // =========================================================
    // GET RESULTS FOR ONE TEST CASE
    // =========================================================

    List<SubmissionResult> findByTestCaseId(
            Long testCaseId
    );

    // =========================================================
    // DELETE ALL RESULTS FOR ONE SUBMISSION
    // =========================================================

    void deleteBySubmissionId(
            Long submissionId
    );
}