package com.codingchallenge.service.impl;

import com.codingchallenge.dto.request.BulkTestCaseRequest;
import com.codingchallenge.dto.request.TestCaseRequest;
import com.codingchallenge.dto.request.UpdateTestCaseRequest;
import com.codingchallenge.dto.response.TestCaseResponse;
import com.codingchallenge.entity.Problem;
import com.codingchallenge.entity.TestCase;
import com.codingchallenge.repository.ProblemRepository;
import com.codingchallenge.repository.TestCaseRepository;
import com.codingchallenge.service.TestCaseService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional
public class TestCaseServiceImpl implements TestCaseService {

    private final TestCaseRepository testCaseRepository;
    private final ProblemRepository problemRepository;

    // =========================================================
    // CREATE SINGLE TEST CASE
    // =========================================================

    @Override
    public TestCaseResponse createTestCase(
            Long problemId,
            TestCaseRequest request
    ) {

        Problem problem =
                problemRepository.findById(problemId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Problem not found with id: "
                                                + problemId
                                )
                        );

        // -----------------------------------------------------
        // VALIDATE ORDER INDEX
        // -----------------------------------------------------

        if (request.getOrderIndex() == null) {
            throw new RuntimeException(
                    "Order index is required."
            );
        }

        if (testCaseRepository
                .existsByProblemIdAndOrderIndex(
                        problemId,
                        request.getOrderIndex()
                )) {

            throw new RuntimeException(
                    "orderIndex "
                            + request.getOrderIndex()
                            + " already exists for this problem."
            );
        }

        // -----------------------------------------------------
        // VALIDATE DUPLICATE INPUT + OUTPUT
        // -----------------------------------------------------

        if (testCaseRepository
                .existsByProblemIdAndInputAndExpectedOutput(
                        problemId,
                        request.getInput(),
                        request.getExpectedOutput()
                )) {

            throw new RuntimeException(
                    "A test case with the same input and expected output already exists."
            );
        }

        // -----------------------------------------------------
        // DEFAULT VALUES
        // -----------------------------------------------------

        Boolean hidden =
                request.getHidden() != null
                        && request.getHidden();

        Long timeLimit =
                request.getTimeLimit() != null
                        ? request.getTimeLimit()
                        : 5000L;

        Long memoryLimit =
                request.getMemoryLimit() != null
                        ? request.getMemoryLimit()
                        : 512L;

        // -----------------------------------------------------
        // CREATE ENTITY
        // -----------------------------------------------------

        TestCase testCase =
                TestCase.builder()
                        .problem(problem)
                        .input(request.getInput())
                        .expectedOutput(request.getExpectedOutput())
                        .hidden(hidden)
                        .orderIndex(request.getOrderIndex())
                        .timeLimit(timeLimit)
                        .memoryLimit(memoryLimit)
                        .explanation(request.getExplanation())
                        .build();

        return convert(
                testCaseRepository.save(testCase)
        );
    }

    // =========================================================
    // GET ALL TEST CASES
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<TestCaseResponse> getProblemTestCases(
            Long problemId
    ) {

        problemRepository.findById(problemId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Problem not found with id: "
                                        + problemId
                        )
                );

        return testCaseRepository
                .findByProblemIdOrderByOrderIndexAsc(problemId)
                .stream()
                .map(this::convert)
                .toList();
    }

    // =========================================================
    // GET VISIBLE TEST CASES
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<TestCaseResponse> getVisibleTestCases(
            Long problemId
    ) {

        problemRepository.findById(problemId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Problem not found with id: "
                                        + problemId
                        )
                );

        return testCaseRepository
                .findByProblemIdAndHiddenFalseOrderByOrderIndexAsc(
                        problemId
                )
                .stream()
                .map(this::convert)
                .toList();
    }

    // =========================================================
    // UPDATE TEST CASE
    // =========================================================

    @Override
    public TestCaseResponse updateTestCase(
            Long id,
            UpdateTestCaseRequest request
    ) {

        TestCase tc =
                testCaseRepository.findById(id)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Test case not found with id: "
                                                + id
                                )
                        );

        Long problemId =
                tc.getProblem().getId();

        // -----------------------------------------------------
        // VALIDATE ORDER INDEX
        // -----------------------------------------------------

        if (request.getOrderIndex() == null) {
            throw new RuntimeException(
                    "Order index is required."
            );
        }

        boolean duplicateOrderIndex =
                testCaseRepository
                        .existsByProblemIdAndOrderIndex(
                                problemId,
                                request.getOrderIndex()
                        );

        if (duplicateOrderIndex
                && !request.getOrderIndex()
                .equals(tc.getOrderIndex())) {

            throw new RuntimeException(
                    "orderIndex "
                            + request.getOrderIndex()
                            + " already exists for this problem."
            );
        }

        // -----------------------------------------------------
        // VALIDATE DUPLICATE INPUT + OUTPUT
        // -----------------------------------------------------

        boolean duplicateInputOutput =
                testCaseRepository
                        .existsByProblemIdAndInputAndExpectedOutput(
                                problemId,
                                request.getInput(),
                                request.getExpectedOutput()
                        );

        boolean sameInputOutput =
                tc.getInput() != null
                        && request.getInput() != null
                        && tc.getExpectedOutput() != null
                        && request.getExpectedOutput() != null
                        && tc.getInput()
                        .trim()
                        .equals(
                                request.getInput()
                                        .trim()
                        )
                        && tc.getExpectedOutput()
                        .trim()
                        .equals(
                                request.getExpectedOutput()
                                        .trim()
                        );

        if (duplicateInputOutput
                && !sameInputOutput) {

            throw new RuntimeException(
                    "A test case with the same input and expected output already exists."
            );
        }

        // -----------------------------------------------------
        // UPDATE BASIC FIELDS
        // -----------------------------------------------------

        tc.setInput(
                request.getInput()
        );

        tc.setExpectedOutput(
                request.getExpectedOutput()
        );

        tc.setHidden(
                request.getHidden() != null
                        && request.getHidden()
        );

        tc.setOrderIndex(
                request.getOrderIndex()
        );

        // -----------------------------------------------------
        // UPDATE TIME LIMIT
        // -----------------------------------------------------

        tc.setTimeLimit(
                request.getTimeLimit() != null
                        ? request.getTimeLimit()
                        : 5000L
        );

        // -----------------------------------------------------
        // UPDATE MEMORY LIMIT
        // -----------------------------------------------------

        tc.setMemoryLimit(
                request.getMemoryLimit() != null
                        ? request.getMemoryLimit()
                        : 512L
        );

        // -----------------------------------------------------
        // UPDATE EXPLANATION
        // -----------------------------------------------------

        tc.setExplanation(
                request.getExplanation()
        );

        return convert(
                testCaseRepository.save(tc)
        );
    }

    // =========================================================
    // DELETE TEST CASE
    // =========================================================

    @Override
    public void deleteTestCase(
            Long id
    ) {

        if (!testCaseRepository.existsById(id)) {

            throw new RuntimeException(
                    "Test case not found with id: "
                            + id
            );
        }

        testCaseRepository.deleteById(id);
    }

    // =========================================================
    // CREATE BULK TEST CASES
    // =========================================================

    @Override
    public List<TestCaseResponse> createBulkTestCases(
            Long problemId,
            BulkTestCaseRequest request
    ) {

        Problem problem =
                problemRepository.findById(problemId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Problem not found with id: "
                                                + problemId
                                )
                        );

        if (request == null
                || request.getTestCases() == null
                || request.getTestCases().isEmpty()) {

            throw new RuntimeException(
                    "At least one test case is required."
            );
        }

        Set<Integer> orderIndexes =
                new HashSet<>();

        Set<String> duplicateInputs =
                new HashSet<>();

        List<TestCase> testCases =
                new ArrayList<>();

        // =====================================================
        // VALIDATE + BUILD
        // =====================================================

        for (TestCaseRequest tc :
                request.getTestCases()) {

            if (tc == null) {

                throw new RuntimeException(
                        "Test case cannot be null."
                );
            }

            if (tc.getOrderIndex() == null) {

                throw new RuntimeException(
                        "Order index is required."
                );
            }

            // -------------------------------------------------
            // DUPLICATE ORDER INDEX IN REQUEST
            // -------------------------------------------------

            if (!orderIndexes.add(
                    tc.getOrderIndex()
            )) {

                throw new RuntimeException(
                        "Duplicate orderIndex found in request: "
                                + tc.getOrderIndex()
                );
            }

            // -------------------------------------------------
            // DUPLICATE INPUT + OUTPUT IN REQUEST
            // -------------------------------------------------

            String key =
                    (tc.getInput() == null
                            ? ""
                            : tc.getInput().trim())
                            + "###"
                            + (tc.getExpectedOutput() == null
                            ? ""
                            : tc.getExpectedOutput().trim());

            if (!duplicateInputs.add(key)) {

                throw new RuntimeException(
                        "Duplicate test case found in request."
                );
            }

            // -------------------------------------------------
            // DUPLICATE ORDER INDEX IN DATABASE
            // -------------------------------------------------

            if (testCaseRepository
                    .existsByProblemIdAndOrderIndex(
                            problemId,
                            tc.getOrderIndex()
                    )) {

                throw new RuntimeException(
                        "orderIndex "
                                + tc.getOrderIndex()
                                + " already exists for this problem."
                );
            }

            // -------------------------------------------------
            // DUPLICATE TEST CASE IN DATABASE
            // -------------------------------------------------

            if (testCaseRepository
                    .existsByProblemIdAndInputAndExpectedOutput(
                            problemId,
                            tc.getInput(),
                            tc.getExpectedOutput()
                    )) {

                throw new RuntimeException(
                        "A test case with the same input and expected output already exists."
                );
            }

            // -------------------------------------------------
            // DEFAULT VALUES
            // -------------------------------------------------

            Boolean hidden =
                    tc.getHidden() != null
                            && tc.getHidden();

            Long timeLimit =
                    tc.getTimeLimit() != null
                            ? tc.getTimeLimit()
                            : 5000L;

            Long memoryLimit =
                    tc.getMemoryLimit() != null
                            ? tc.getMemoryLimit()
                            : 512L;

            // -------------------------------------------------
            // BUILD ENTITY
            // -------------------------------------------------

            testCases.add(
                    TestCase.builder()
                            .problem(problem)
                            .input(tc.getInput())
                            .expectedOutput(
                                    tc.getExpectedOutput()
                            )
                            .hidden(hidden)
                            .orderIndex(
                                    tc.getOrderIndex()
                            )
                            .timeLimit(timeLimit)
                            .memoryLimit(memoryLimit)
                            .explanation(
                                    tc.getExplanation()
                            )
                            .build()
            );
        }

        // =====================================================
        // SAVE ALL
        // =====================================================

        return testCaseRepository
                .saveAll(testCases)
                .stream()
                .map(this::convert)
                .toList();
    }

    // =========================================================
    // ENTITY -> RESPONSE
    // =========================================================

    private TestCaseResponse convert(
            TestCase tc
    ) {

        return TestCaseResponse.builder()

                .id(
                        tc.getId()
                )

                .problemId(
                        tc.getProblem() != null
                                ? tc.getProblem().getId()
                                : null
                )

                .input(
                        tc.getInput()
                )

                .expectedOutput(
                        tc.getExpectedOutput()
                )

                .hidden(
                        tc.getHidden()
                )

                .orderIndex(
                        tc.getOrderIndex()
                )

                .timeLimit(
                        tc.getTimeLimit()
                )

                .memoryLimit(
                        tc.getMemoryLimit()
                )

                .explanation(
                        tc.getExplanation()
                )

                .createdAt(
                        tc.getCreatedAt()
                )

                .build();
    }
}