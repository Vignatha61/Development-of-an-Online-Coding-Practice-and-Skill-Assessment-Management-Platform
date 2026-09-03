package com.codingchallenge.repository;

import com.codingchallenge.entity.TestCase;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TestCaseRepository
        extends JpaRepository<TestCase, Long> {

    List<TestCase> findByProblemId(
            Long problemId
    );

    List<TestCase> findByProblemIdOrderByOrderIndexAsc(
            Long problemId
    );

    List<TestCase>
    findByProblemIdAndHiddenFalseOrderByOrderIndexAsc(
            Long problemId
    );

    List<TestCase>
    findByProblemIdAndHiddenTrueOrderByOrderIndexAsc(
            Long problemId
    );

    Optional<TestCase> findByIdAndProblemId(
            Long id,
            Long problemId
    );

    boolean existsByProblemIdAndInputAndExpectedOutput(
            Long problemId,
            String input,
            String expectedOutput
    );

    boolean existsByProblemIdAndOrderIndex(
            Long problemId,
            Integer orderIndex
    );

    long countByProblemId(
            Long problemId
    );

    long countByProblemIdAndHiddenFalse(
            Long problemId
    );

    long countByProblemIdAndHiddenTrue(
            Long problemId
    );

    void deleteByProblemId(
            Long problemId
    );
}