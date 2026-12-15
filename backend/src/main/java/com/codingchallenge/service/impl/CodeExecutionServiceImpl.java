
package com.codingchallenge.service.impl;

import com.codingchallenge.dto.response.RunSampleResponse;
import com.codingchallenge.dto.response.SampleTestCaseResultResponse;
import com.codingchallenge.entity.ContestSubmission;
import com.codingchallenge.entity.Submission;
import com.codingchallenge.entity.SubmissionResult;
import com.codingchallenge.entity.TestCase;
import com.codingchallenge.enums.SubmissionStatus;
import com.codingchallenge.repository.ContestSubmissionRepository;
import com.codingchallenge.repository.SubmissionRepository;
import com.codingchallenge.repository.SubmissionResultRepository;
import com.codingchallenge.repository.TestCaseRepository;
import com.codingchallenge.service.CodeExecutionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Slf4j
@Service
@RequiredArgsConstructor
public class CodeExecutionServiceImpl implements CodeExecutionService {

    private final SubmissionRepository submissionRepository;
    private final ContestSubmissionRepository contestSubmissionRepository;
    private final TestCaseRepository testCaseRepository;
    private final SubmissionResultRepository submissionResultRepository;
    private final OnlineCompilerService onlineCompilerService;

    // =========================================================
    // NORMAL SUBMISSION
    // =========================================================

    @Override
    public Submission executeSubmission(Submission submission) {

        submission.setStatus(SubmissionStatus.RUNNING);
        submission.setErrorMessage(null);
        submission.setExecutionTime(0L);
        submission.setMemoryUsed(0L);
        submission.setTotalTestCases(0);
        submission.setPassedTestCases(0);
        submission.setFailedTestCases(0);

        submissionRepository.save(submission);

        if (submission.getId() != null) {
            submissionResultRepository.deleteBySubmissionId(
                    submission.getId()
            );
        }

        try {
            validateCode(submission.getLanguage(), submission.getSourceCode());

            if (submission.getProblem() == null
                    || submission.getProblem().getId() == null) {
                throw new IllegalArgumentException("Problem is required.");
            }

            List<TestCase> cases =
                    testCaseRepository.findByProblemIdOrderByOrderIndexAsc(
                            submission.getProblem().getId()
                    );

            List<OnlineCompilerService.TestInput> inputs =
                    toCompilerInputs(cases);

            submission.setTotalTestCases(cases.size());

            if (cases.isEmpty()) {
                updateSubmission(
                        submission,
                        SubmissionStatus.ACCEPTED,
                        0L,
                        0L
                );
                return submission;
            }

            OnlineCompilerService.BatchExecutionResult batch =
                    onlineCompilerService.runTests(
                            submission.getLanguage(),
                            submission.getSourceCode(),
                            inputs
                    );

            if (batch.compileError() != null
                    && !batch.compileError().isBlank()) {
                submission.setErrorMessage(batch.compileError());
                updateSubmission(
                        submission,
                        SubmissionStatus.COMPILATION_ERROR,
                        0L,
                        0L
                );
                return submission;
            }

            processNormalResults(submission, cases, batch);

        } catch (Exception e) {
            log.error("Online execution failed for submission {}",
                    submission.getId(), e);

            submission.setErrorMessage(errorMessage(e));

            updateSubmission(
                    submission,
                    SubmissionStatus.RUNTIME_ERROR,
                    valueOrZero(submission.getExecutionTime()),
                    valueOrZero(submission.getMemoryUsed())
            );
        }

        return submissionRepository.findById(submission.getId())
                .orElse(submission);
    }

    private void processNormalResults(
            Submission submission,
            List<TestCase> cases,
            OnlineCompilerService.BatchExecutionResult batch
    ) {
        List<OnlineCompilerService.TestResult> results = batch.results();

        int passed = 0;
        int failed = 0;
        long totalTime = 0L;
        long maxMemory = 0L;
        SubmissionStatus finalStatus = SubmissionStatus.ACCEPTED;
        String finalError = null;

        for (int i = 0; i < results.size() && i < cases.size(); i++) {
            OnlineCompilerService.TestResult result = results.get(i);

            if ("skipped".equalsIgnoreCase(result.verdict())) {
                continue;
            }

            TestCase testCase = cases.get(i);
            SubmissionStatus status = mapStatus(result.verdict());

            long time = parseTime(result.executionTime());
            long memory = parseMemory(result.memory());

            totalTime += time;
            maxMemory = Math.max(maxMemory, memory);

            String actualOutput = Boolean.TRUE.equals(testCase.getHidden())
                    ? ""
                    : safe(result.output());

            String error = status == SubmissionStatus.ACCEPTED
                    ? null
                    : safeError(result, status);

            SubmissionResult savedResult =
                    SubmissionResult.builder()
                            .submission(submission)
                            .testCase(testCase)
                            .status(status)
                            .executionTime(time)
                            .memoryUsed(memory)
                            .actualOutput(actualOutput)
                            .errorMessage(error)
                            .build();

            submissionResultRepository.save(savedResult);

            if (status == SubmissionStatus.ACCEPTED) {
                passed++;
            } else {
                failed++;
                if (finalStatus == SubmissionStatus.ACCEPTED) {
                    finalStatus = status;
                    finalError = error;
                }
                break;
            }
        }

        if (results.isEmpty()
                && (batch.verdict() == null || batch.verdict().isBlank())) {
            throw new IllegalStateException(
                    "Compiler returned no test results."
            );
        }

        submission.setPassedTestCases(passed);
        submission.setFailedTestCases(failed);
        submission.setErrorMessage(finalError);

        updateSubmission(
                submission,
                finalStatus,
                totalTime,
                maxMemory
        );
    }

    // =========================================================
    // CONTEST SUBMISSION
    // =========================================================

    @Override
    public ContestSubmission executeContestSubmission(
            ContestSubmission submission
    ) {
        if (submission == null) {
            return null;
        }

        submission.setStatus(SubmissionStatus.RUNNING);
        submission.setErrorMessage(null);
        submission.setExecutionTime(0L);
        submission.setMemoryUsed(0L);
        submission.setTotalTestCases(0);
        submission.setPassedTestCases(0);
        submission.setFailedTestCases(0);

        contestSubmissionRepository.save(submission);

        try {
            validateCode(submission.getLanguage(), submission.getSourceCode());

            if (submission.getProblem() == null
                    || submission.getProblem().getId() == null) {
                throw new IllegalArgumentException("Contest problem is required.");
            }

            List<TestCase> cases =
                    testCaseRepository.findByProblemIdOrderByOrderIndexAsc(
                            submission.getProblem().getId()
                    );

            submission.setTotalTestCases(cases.size());

            if (cases.isEmpty()) {
                updateContestSubmission(
                        submission,
                        SubmissionStatus.ACCEPTED,
                        0L,
                        0L
                );
                return submission;
            }

            OnlineCompilerService.BatchExecutionResult batch =
                    onlineCompilerService.runTests(
                            submission.getLanguage(),
                            submission.getSourceCode(),
                            toCompilerInputs(cases)
                    );

            if (batch.compileError() != null
                    && !batch.compileError().isBlank()) {
                submission.setErrorMessage(batch.compileError());
                updateContestSubmission(
                        submission,
                        SubmissionStatus.COMPILATION_ERROR,
                        0L,
                        0L
                );
                return submission;
            }

            int passed = 0;
            int failed = 0;
            long totalTime = 0L;
            long maxMemory = 0L;
            SubmissionStatus finalStatus = SubmissionStatus.ACCEPTED;
            String finalError = null;

            List<OnlineCompilerService.TestResult> results = batch.results();

            for (OnlineCompilerService.TestResult result : results) {
                if ("skipped".equalsIgnoreCase(result.verdict())) {
                    continue;
                }

                SubmissionStatus status = mapStatus(result.verdict());
                totalTime += parseTime(result.executionTime());
                maxMemory = Math.max(maxMemory, parseMemory(result.memory()));

                if (status == SubmissionStatus.ACCEPTED) {
                    passed++;
                } else {
                    failed++;
                    finalStatus = status;
                    finalError = safeError(result, status);
                    break;
                }
            }

            submission.setPassedTestCases(passed);
            submission.setFailedTestCases(failed);
            submission.setErrorMessage(finalError);

            updateContestSubmission(
                    submission,
                    finalStatus,
                    totalTime,
                    maxMemory
            );

        } catch (Exception e) {
            log.error("Contest execution failed for submission {}",
                    submission.getId(), e);

            submission.setErrorMessage(errorMessage(e));

            updateContestSubmission(
                    submission,
                    SubmissionStatus.RUNTIME_ERROR,
                    valueOrZero(submission.getExecutionTime()),
                    valueOrZero(submission.getMemoryUsed())
            );
        }

        return contestSubmissionRepository.findById(submission.getId())
                .orElse(submission);
    }

    // =========================================================
    // SAMPLE TESTS
    // =========================================================

    @Override
    public RunSampleResponse runSampleTests(
            Long problemId,
            String sourceCode,
            String language
    ) {
        List<SampleTestCaseResultResponse> responseCases =
                new ArrayList<>();

        try {
            if (problemId == null) {
                return sampleError(
                        SubmissionStatus.RUNTIME_ERROR,
                        "Problem ID is required."
                );
            }

            validateCode(language, sourceCode);

            List<TestCase> cases =
                    testCaseRepository
                            .findByProblemIdAndHiddenFalseOrderByOrderIndexAsc(
                                    problemId
                            );

            if (cases.isEmpty()) {
                return RunSampleResponse.builder()
                        .status(SubmissionStatus.ACCEPTED)
                        .totalTestCases(0)
                        .passedTestCases(0)
                        .failedTestCases(0)
                        .executionTime(0L)
                        .memoryUsed(0L)
                        .errorMessage(null)
                        .testCases(responseCases)
                        .build();
            }

            OnlineCompilerService.BatchExecutionResult batch =
                    onlineCompilerService.runTests(
                            language,
                            sourceCode,
                            toCompilerInputs(cases)
                    );

            if (batch.compileError() != null
                    && !batch.compileError().isBlank()) {
                return sampleError(
                        SubmissionStatus.COMPILATION_ERROR,
                        batch.compileError()
                );
            }

            int passed = 0;
            int failed = 0;
            long totalTime = 0L;
            long maxMemory = 0L;
            SubmissionStatus finalStatus = SubmissionStatus.ACCEPTED;
            String finalError = null;

            List<OnlineCompilerService.TestResult> results = batch.results();

            for (int i = 0; i < results.size() && i < cases.size(); i++) {
                OnlineCompilerService.TestResult result = results.get(i);

                if ("skipped".equalsIgnoreCase(result.verdict())) {
                    continue;
                }

                TestCase testCase = cases.get(i);
                SubmissionStatus status = mapStatus(result.verdict());
                long time = parseTime(result.executionTime());
                long memory = parseMemory(result.memory());

                totalTime += time;
                maxMemory = Math.max(maxMemory, memory);

                String error = status == SubmissionStatus.ACCEPTED
                        ? null
                        : safeError(result, status);

                responseCases.add(
                        SampleTestCaseResultResponse.builder()
                                .testCaseId(testCase.getId())
                                .orderIndex(testCase.getOrderIndex())
                                .input(testCase.getInput())
                                .expectedOutput(testCase.getExpectedOutput())
                                .actualOutput(safe(result.output()))
                                .status(status)
                                .executionTime(time)
                                .memoryUsed(memory)
                                .errorMessage(error)
                                .build()
                );

                if (status == SubmissionStatus.ACCEPTED) {
                    passed++;
                } else {
                    failed++;
                    finalStatus = status;
                    finalError = error;
                    break;
                }
            }

            return RunSampleResponse.builder()
                    .status(finalStatus)
                    .totalTestCases(cases.size())
                    .passedTestCases(passed)
                    .failedTestCases(failed)
                    .executionTime(totalTime)
                    .memoryUsed(maxMemory)
                    .errorMessage(finalError)
                    .testCases(responseCases)
                    .build();

        } catch (Exception e) {
            log.error("Sample execution failed for problem {}", problemId, e);
            return sampleError(
                    SubmissionStatus.RUNTIME_ERROR,
                    errorMessage(e)
            );
        }
    }

    // =========================================================
    // ONLINE COMPILER HELPERS
    // =========================================================

    private List<OnlineCompilerService.TestInput> toCompilerInputs(
            List<TestCase> cases
    ) {
        List<OnlineCompilerService.TestInput> inputs = new ArrayList<>();

        for (TestCase testCase : cases) {
            inputs.add(
                    new OnlineCompilerService.TestInput(
                            safe(testCase.getInput()),
                            safe(testCase.getExpectedOutput()),
                            Boolean.TRUE.equals(testCase.getHidden())
                    )
            );
        }

        return inputs;
    }

    private void validateCode(String language, String sourceCode) {
        if (language == null || language.isBlank()) {
            throw new IllegalArgumentException(
                    "Programming language was not provided."
            );
        }

        if (sourceCode == null || sourceCode.isBlank()) {
            throw new IllegalArgumentException("Source code is required.");
        }
    }

    private SubmissionStatus mapStatus(String verdict) {
        String value = verdict == null
                ? ""
                : verdict.trim().toLowerCase(Locale.ROOT);

        return switch (value) {
            case "accepted" -> SubmissionStatus.ACCEPTED;
            case "wrong_answer" -> SubmissionStatus.WRONG_ANSWER;
            case "compilation_error" -> SubmissionStatus.COMPILATION_ERROR;
            case "time_limit_exceeded" -> SubmissionStatus.TIME_LIMIT_EXCEEDED;
            case "memory_limit_exceeded" -> SubmissionStatus.MEMORY_LIMIT_EXCEEDED;
            case "runtime_error", "output_limit_exceeded", "internal_error" ->
                    SubmissionStatus.RUNTIME_ERROR;
            case "incomplete" ->
                    throw new IllegalStateException(
                            "Compiler returned an incomplete result. Please retry."
                    );
            case "skipped" -> SubmissionStatus.RUNTIME_ERROR;
            default -> SubmissionStatus.RUNTIME_ERROR;
        };
    }

    private String safeError(
            OnlineCompilerService.TestResult result,
            SubmissionStatus status
    ) {
        if (result.error() != null && !result.error().isBlank()) {
            return result.error().trim();
        }

        return switch (status) {
            case WRONG_ANSWER -> "Expected output does not match actual output.";
            case TIME_LIMIT_EXCEEDED -> "Program execution exceeded the time limit.";
            case MEMORY_LIMIT_EXCEEDED -> "Program exceeded the memory limit.";
            case COMPILATION_ERROR -> "Compilation failed.";
            default -> "Program execution failed.";
        };
    }

    private long parseTime(String value) {
        if (value == null || value.isBlank()) {
            return 0L;
        }

        try {
            String number = value.replaceAll("[^0-9.]", "");
            if (number.isBlank()) {
                return 0L;
            }
            return Math.max(0L, Math.round(Double.parseDouble(number) * 1000.0));
        } catch (Exception ignored) {
            return 0L;
        }
    }

    private long parseMemory(String value) {
        if (value == null || value.isBlank()) {
            return 0L;
        }

        try {
            String lower = value.toLowerCase(Locale.ROOT);
            String number = lower.replaceAll("[^0-9.]", "");
            if (number.isBlank()) {
                return 0L;
            }

            double amount = Double.parseDouble(number);

            if (lower.contains("gb")) {
                return Math.round(amount * 1024.0);
            }
            if (lower.contains("kb")) {
                return Math.round(amount / 1024.0);
            }
            if (lower.contains("byte") || lower.matches(".*\\bb\\b.*")) {
                return Math.round(amount / (1024.0 * 1024.0));
            }

            // OnlineCompiler memory values without a unit are treated as KB.
            return Math.round(amount / 1024.0);

        } catch (Exception ignored) {
            return 0L;
        }
    }

    private String safe(String value) {
        return value == null ? "" : value;
    }

    private String errorMessage(Exception e) {
        if (e == null || e.getMessage() == null || e.getMessage().isBlank()) {
            return "Unknown execution error.";
        }
        return e.getMessage();
    }

    private long valueOrZero(Long value) {
        return value == null ? 0L : value;
    }

    // =========================================================
    // DATABASE UPDATES
    // =========================================================

    private void updateSubmission(
            Submission submission,
            SubmissionStatus status,
            long executionTime,
            long memoryUsed
    ) {
        submission.setStatus(status);
        submission.setExecutionTime(Math.max(0L, executionTime));
        submission.setMemoryUsed(Math.max(0L, memoryUsed));

        if (submission.getTotalTestCases() == null) {
            submission.setTotalTestCases(0);
        }
        if (submission.getPassedTestCases() == null) {
            submission.setPassedTestCases(0);
        }
        if (submission.getFailedTestCases() == null) {
            submission.setFailedTestCases(0);
        }

        submissionRepository.save(submission);
    }

    private void updateContestSubmission(
            ContestSubmission submission,
            SubmissionStatus status,
            long executionTime,
            long memoryUsed
    ) {
        submission.setStatus(status);
        submission.setExecutionTime(Math.max(0L, executionTime));
        submission.setMemoryUsed(Math.max(0L, memoryUsed));

        if (submission.getTotalTestCases() == null) {
            submission.setTotalTestCases(0);
        }
        if (submission.getPassedTestCases() == null) {
            submission.setPassedTestCases(0);
        }
        if (submission.getFailedTestCases() == null) {
            submission.setFailedTestCases(0);
        }

        contestSubmissionRepository.save(submission);
    }

    private RunSampleResponse sampleError(
            SubmissionStatus status,
            String message
    ) {
        return RunSampleResponse.builder()
                .status(status)
                .totalTestCases(0)
                .passedTestCases(0)
                .failedTestCases(0)
                .executionTime(0L)
                .memoryUsed(0L)
                .errorMessage(message)
                .testCases(new ArrayList<>())
                .build();
    }
}
