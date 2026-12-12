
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

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Slf4j
@Service
@RequiredArgsConstructor
public class CodeExecutionServiceImpl implements CodeExecutionService {

    private static final String API_URL =
            "https://api.onlinecompiler.io/api/run-tests/";

    private static final int TIME_LIMIT_SECONDS = 5;
    private static final int MEMORY_LIMIT_MB = 512;

    // Keep each request below the Free-plan maximum.
    private static final int TEST_BATCH_SIZE = 20;

    private static final HttpClient HTTP_CLIENT =
            HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(15))
                    .build();

    private final SubmissionRepository submissionRepository;
    private final ContestSubmissionRepository contestSubmissionRepository;
    private final TestCaseRepository testCaseRepository;
    private final SubmissionResultRepository submissionResultRepository;
    private final ObjectMapper objectMapper;

    @Value("${ONLINECOMPILER_API_KEY:}")
    private String apiKey;

    private record ExecutionResult(
            SubmissionStatus status,
            String actualOutput,
            String errorMessage,
            long executionTime,
            long memoryUsed,
            boolean skipped
    ) {}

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
            if (submission.getLanguage() == null
                    || submission.getLanguage().isBlank()) {

                return failSubmission(
                        submission,
                        SubmissionStatus.COMPILATION_ERROR,
                        "Programming language was not provided."
                );
            }

            if (submission.getSourceCode() == null
                    || submission.getSourceCode().isBlank()) {

                return failSubmission(
                        submission,
                        SubmissionStatus.COMPILATION_ERROR,
                        "Source code is required."
                );
            }

            if (submission.getProblem() == null
                    || submission.getProblem().getId() == null) {

                return failSubmission(
                        submission,
                        SubmissionStatus.RUNTIME_ERROR,
                        "Problem is required."
                );
            }

            String compiler = getCompilerId(submission.getLanguage());

            if (compiler == null) {
                return failSubmission(
                        submission,
                        SubmissionStatus.COMPILATION_ERROR,
                        "Unsupported programming language: "
                                + submission.getLanguage()
                );
            }

            List<TestCase> testCases =
                    testCaseRepository.findByProblemIdOrderByOrderIndexAsc(
                            submission.getProblem().getId()
                    );

            runNormalTestCases(
                    submission,
                    testCases,
                    compiler
            );

        } catch (Exception e) {
            log.error(
                    "OnlineCompiler execution failed for submission {}",
                    submission.getId(),
                    e
            );

            return failSubmission(
                    submission,
                    SubmissionStatus.RUNTIME_ERROR,
                    getExceptionMessage(e)
            );
        }

        return submissionRepository.findById(submission.getId())
                .orElse(submission);
    }

    // =========================================================
    // NORMAL SUBMISSION TEST CASES
    // =========================================================

    private void runNormalTestCases(
            Submission submission,
            List<TestCase> testCases,
            String compiler
    ) throws Exception {

        int totalCases = testCases.size();

        submission.setTotalTestCases(totalCases);
        submission.setPassedTestCases(0);
        submission.setFailedTestCases(0);
        submission.setExecutionTime(0L);
        submission.setMemoryUsed(0L);

        submissionRepository.save(submission);

        if (testCases.isEmpty()) {
            updateSubmission(
                    submission,
                    SubmissionStatus.ACCEPTED,
                    0L,
                    0L
            );
            return;
        }

        int passed = 0;
        int failed = 0;

        long totalTime = 0L;
        long maximumMemory = 0L;

        SubmissionStatus finalStatus = SubmissionStatus.ACCEPTED;
        String finalError = null;

        boolean stop = false;

        for (int start = 0;
             start < testCases.size() && !stop;
             start += TEST_BATCH_SIZE) {

            int end = Math.min(
                    start + TEST_BATCH_SIZE,
                    testCases.size()
            );

            List<TestCase> batch =
                    testCases.subList(start, end);

            JsonNode response = callRunTests(
                    submission.getSourceCode(),
                    compiler,
                    batch,
                    true
            );

            JsonNode results = response.path("tests");

            if (!results.isArray()
                    || results.size() != batch.size()) {
                throw new IllegalStateException(
                        "OnlineCompiler returned an incomplete test result."
                );
            }

            for (int i = 0; i < batch.size(); i++) {

                TestCase testCase = batch.get(i);
                JsonNode item = results.get(i);

                ExecutionResult result =
                        parseExecutionResult(item, response);

                if (result.skipped()) {
                    break;
                }

                totalTime += result.executionTime();
                maximumMemory = Math.max(
                        maximumMemory,
                        result.memoryUsed()
                );

                SubmissionStatus status = result.status();

                // Preserve the application's original output comparison.
                if (!Boolean.TRUE.equals(testCase.getHidden())
                        && status == SubmissionStatus.WRONG_ANSWER
                        && normalizeOutput(result.actualOutput())
                        .equals(normalizeOutput(
                                testCase.getExpectedOutput()
                        ))) {

                    status = SubmissionStatus.ACCEPTED;
                }

                if (status == SubmissionStatus.ACCEPTED) {
                    passed++;
                } else {
                    failed++;
                }

                SubmissionResult savedResult =
                        SubmissionResult.builder()
                                .submission(submission)
                                .testCase(testCase)
                                .status(status)
                                .executionTime(result.executionTime())
                                .memoryUsed(result.memoryUsed())
                                .actualOutput(
                                        Boolean.TRUE.equals(testCase.getHidden())
                                                ? null
                                                : normalizeOutput(
                                                        result.actualOutput()
                                                )
                                )
                                .errorMessage(
                                        status == SubmissionStatus.ACCEPTED
                                                ? null
                                                : result.errorMessage()
                                )
                                .build();

                submissionResultRepository.save(savedResult);

                submission.setPassedTestCases(passed);
                submission.setFailedTestCases(failed);
                submission.setExecutionTime(totalTime);
                submission.setMemoryUsed(maximumMemory);

                submissionRepository.save(submission);

                if (status != SubmissionStatus.ACCEPTED) {
                    finalStatus = status;
                    finalError = result.errorMessage();
                    stop = true;
                    break;
                }
            }
        }

        submission.setErrorMessage(finalError);

        updateSubmission(
                submission,
                finalStatus,
                totalTime,
                maximumMemory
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
            if (submission.getLanguage() == null
                    || submission.getLanguage().isBlank()) {

                return failContestSubmission(
                        submission,
                        SubmissionStatus.COMPILATION_ERROR,
                        "Programming language was not provided."
                );
            }

            if (submission.getSourceCode() == null
                    || submission.getSourceCode().isBlank()) {

                return failContestSubmission(
                        submission,
                        SubmissionStatus.COMPILATION_ERROR,
                        "Source code is required."
                );
            }

            if (submission.getProblem() == null
                    || submission.getProblem().getId() == null) {

                return failContestSubmission(
                        submission,
                        SubmissionStatus.RUNTIME_ERROR,
                        "Contest problem is required."
                );
            }

            String compiler = getCompilerId(submission.getLanguage());

            if (compiler == null) {
                return failContestSubmission(
                        submission,
                        SubmissionStatus.COMPILATION_ERROR,
                        "Unsupported programming language: "
                                + submission.getLanguage()
                );
            }

            List<TestCase> testCases =
                    testCaseRepository.findByProblemIdOrderByOrderIndexAsc(
                            submission.getProblem().getId()
                    );

            runContestTestCases(
                    submission,
                    testCases,
                    compiler
            );

        } catch (Exception e) {
            log.error(
                    "Contest execution failed for submission {}",
                    submission.getId(),
                    e
            );

            return failContestSubmission(
                    submission,
                    SubmissionStatus.RUNTIME_ERROR,
                    getExceptionMessage(e)
            );
        }

        return contestSubmissionRepository.findById(submission.getId())
                .orElse(submission);
    }

    // =========================================================
    // CONTEST TEST CASES
    // =========================================================

    private void runContestTestCases(
            ContestSubmission submission,
            List<TestCase> testCases,
            String compiler
    ) throws Exception {

        int totalCases = testCases.size();

        submission.setTotalTestCases(totalCases);
        submission.setPassedTestCases(0);
        submission.setFailedTestCases(0);

        contestSubmissionRepository.save(submission);

        if (testCases.isEmpty()) {
            updateContestSubmission(
                    submission,
                    SubmissionStatus.ACCEPTED,
                    0L,
                    0L
            );
            return;
        }

        int passed = 0;
        int failed = 0;

        long totalTime = 0L;
        long maximumMemory = 0L;

        SubmissionStatus finalStatus = SubmissionStatus.ACCEPTED;
        String finalError = null;

        boolean stop = false;

        for (int start = 0;
             start < testCases.size() && !stop;
             start += TEST_BATCH_SIZE) {

            int end = Math.min(
                    start + TEST_BATCH_SIZE,
                    testCases.size()
            );

            List<TestCase> batch =
                    testCases.subList(start, end);

            JsonNode response = callRunTests(
                    submission.getSourceCode(),
                    compiler,
                    batch,
                    true
            );

            JsonNode results = response.path("tests");

            if (!results.isArray()
                    || results.size() != batch.size()) {
                throw new IllegalStateException(
                        "OnlineCompiler returned an incomplete contest result."
                );
            }

            for (int i = 0; i < batch.size(); i++) {

                ExecutionResult result =
                        parseExecutionResult(
                                results.get(i),
                                response
                        );

                if (result.skipped()) {
                    break;
                }

                totalTime += result.executionTime();

                maximumMemory = Math.max(
                        maximumMemory,
                        result.memoryUsed()
                );

                SubmissionStatus status = result.status();

                TestCase testCase = batch.get(i);

                if (!Boolean.TRUE.equals(testCase.getHidden())
                        && status == SubmissionStatus.WRONG_ANSWER
                        && normalizeOutput(result.actualOutput())
                        .equals(normalizeOutput(
                                testCase.getExpectedOutput()
                        ))) {

                    status = SubmissionStatus.ACCEPTED;
                }

                if (status == SubmissionStatus.ACCEPTED) {
                    passed++;
                } else {
                    failed++;
                }

                submission.setPassedTestCases(passed);
                submission.setFailedTestCases(failed);
                submission.setExecutionTime(totalTime);
                submission.setMemoryUsed(maximumMemory);

                contestSubmissionRepository.save(submission);

                if (status != SubmissionStatus.ACCEPTED) {
                    finalStatus = status;
                    finalError = result.errorMessage();
                    stop = true;
                    break;
                }
            }
        }

        submission.setErrorMessage(finalError);

        updateContestSubmission(
                submission,
                finalStatus,
                totalTime,
                maximumMemory
        );
    }

    // =========================================================
    // RUN VISIBLE SAMPLE TEST CASES
    // =========================================================

    @Override
    public RunSampleResponse runSampleTests(
            Long problemId,
            String sourceCode,
            String language
    ) {

        List<SampleTestCaseResultResponse> sampleResults =
                new ArrayList<>();

        long totalTime = 0L;
        long maximumMemory = 0L;

        int passed = 0;
        int failed = 0;

        try {
            if (problemId == null) {
                return buildErrorSampleResponse(
                        SubmissionStatus.RUNTIME_ERROR,
                        "Problem ID is required."
                );
            }

            if (sourceCode == null || sourceCode.isBlank()) {
                return buildErrorSampleResponse(
                        SubmissionStatus.COMPILATION_ERROR,
                        "Source code is required."
                );
            }

            if (language == null || language.isBlank()) {
                return buildErrorSampleResponse(
                        SubmissionStatus.COMPILATION_ERROR,
                        "Programming language was not provided."
                );
            }

            String compiler = getCompilerId(language);

            if (compiler == null) {
                return buildErrorSampleResponse(
                        SubmissionStatus.COMPILATION_ERROR,
                        "Unsupported programming language: " + language
                );
            }

            List<TestCase> testCases =
                    testCaseRepository
                            .findByProblemIdAndHiddenFalseOrderByOrderIndexAsc(
                                    problemId
                            );

            if (testCases.isEmpty()) {
                return RunSampleResponse.builder()
                        .status(SubmissionStatus.ACCEPTED)
                        .totalTestCases(0)
                        .passedTestCases(0)
                        .failedTestCases(0)
                        .executionTime(0L)
                        .memoryUsed(0L)
                        .errorMessage(null)
                        .testCases(sampleResults)
                        .build();
            }

            for (int start = 0;
                 start < testCases.size();
                 start += TEST_BATCH_SIZE) {

                int end = Math.min(
                        start + TEST_BATCH_SIZE,
                        testCases.size()
                );

                List<TestCase> batch =
                        testCases.subList(start, end);

                // Samples continue after wrong answers so that all
                // visible sample results can be displayed.
                JsonNode response = callRunTests(
                        sourceCode,
                        compiler,
                        batch,
                        false
                );

                JsonNode results = response.path("tests");

                if (!results.isArray()
                        || results.size() != batch.size()) {
                    throw new IllegalStateException(
                            "OnlineCompiler returned incomplete sample results."
                    );
                }

                for (int i = 0; i < batch.size(); i++) {

                    TestCase testCase = batch.get(i);

                    ExecutionResult result =
                            parseExecutionResult(
                                    results.get(i),
                                    response
                            );

                    if (result.skipped()) {
                        throw new IllegalStateException(
                                "OnlineCompiler could not start every sample test. Please try again."
                        );
                    }

                    totalTime += result.executionTime();

                    maximumMemory = Math.max(
                            maximumMemory,
                            result.memoryUsed()
                    );

                    SubmissionStatus status = result.status();

                    if (status == SubmissionStatus.WRONG_ANSWER
                            && normalizeOutput(result.actualOutput())
                            .equals(normalizeOutput(
                                    testCase.getExpectedOutput()
                            ))) {

                        status = SubmissionStatus.ACCEPTED;
                    }

                    String error = status == SubmissionStatus.ACCEPTED
                            ? null
                            : result.errorMessage();

                    if (status == SubmissionStatus.ACCEPTED) {
                        passed++;
                    } else {
                        failed++;
                    }

                    sampleResults.add(
                            SampleTestCaseResultResponse.builder()
                                    .testCaseId(testCase.getId())
                                    .orderIndex(testCase.getOrderIndex())
                                    .input(testCase.getInput())
                                    .expectedOutput(
                                            testCase.getExpectedOutput()
                                    )
                                    .actualOutput(
                                            normalizeOutput(
                                                    result.actualOutput()
                                            )
                                    )
                                    .status(status)
                                    .executionTime(
                                            result.executionTime()
                                    )
                                    .memoryUsed(
                                            result.memoryUsed()
                                    )
                                    .errorMessage(error)
                                    .build()
                    );
                }
            }

            SubmissionStatus finalStatus =
                    failed == 0
                            ? SubmissionStatus.ACCEPTED
                            : determineFinalStatus(sampleResults);

            String finalError =
                    failed == 0
                            ? null
                            : determineFinalErrorMessage(sampleResults);

            return RunSampleResponse.builder()
                    .status(finalStatus)
                    .totalTestCases(testCases.size())
                    .passedTestCases(passed)
                    .failedTestCases(failed)
                    .executionTime(totalTime)
                    .memoryUsed(maximumMemory)
                    .errorMessage(finalError)
                    .testCases(sampleResults)
                    .build();

        } catch (Exception e) {
            log.error(
                    "Sample execution failed for problem {}",
                    problemId,
                    e
            );

            return RunSampleResponse.builder()
                    .status(SubmissionStatus.RUNTIME_ERROR)
                    .totalTestCases(sampleResults.size())
                    .passedTestCases(passed)
                    .failedTestCases(failed)
                    .executionTime(totalTime)
                    .memoryUsed(maximumMemory)
                    .errorMessage(getExceptionMessage(e))
                    .testCases(sampleResults)
                    .build();
        }
    }

    // =========================================================
    // ONLINECOMPILER API REQUEST
    // =========================================================

    private JsonNode callRunTests(
            String sourceCode,
            String compiler,
            List<TestCase> testCases,
            boolean stopOnFailure
    ) throws Exception {

        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException(
                    "ONLINECOMPILER_API_KEY is missing from the backend environment."
            );
        }

        ObjectNode requestBody =
                objectMapper.createObjectNode();

        requestBody.put("compiler", compiler);
        requestBody.put("code", sourceCode);
        requestBody.put("time_limit", TIME_LIMIT_SECONDS);
        requestBody.put("memory_limit", MEMORY_LIMIT_MB);
        requestBody.put("checker", "tokens");
        requestBody.put("stop_on_failure", stopOnFailure);

        ArrayNode testsArray = requestBody.putArray("tests");

        for (TestCase testCase : testCases) {

            ObjectNode test = testsArray.addObject();

            test.put(
                    "input",
                    testCase.getInput() == null
                            ? ""
                            : testCase.getInput()
            );

            test.put(
                    "expected_output",
                    testCase.getExpectedOutput() == null
                            ? ""
                            : testCase.getExpectedOutput()
            );

            test.put(
                    "hidden",
                    Boolean.TRUE.equals(testCase.getHidden())
            );
        }

        String jsonBody =
                objectMapper.writeValueAsString(requestBody);

        HttpRequest request =
                HttpRequest.newBuilder()
                        .uri(URI.create(API_URL))
                        .timeout(Duration.ofSeconds(70))
                        .header("Authorization", apiKey)
                        .header("Content-Type", "application/json")
                        .POST(
                                HttpRequest.BodyPublishers.ofString(
                                        jsonBody
                                )
                        )
                        .build();

        HttpResponse<String> response =
                HTTP_CLIENT.send(
                        request,
                        HttpResponse.BodyHandlers.ofString()
                );

        if (response.statusCode() != 200) {

            String message = response.body();

            try {
                JsonNode errorJson =
                        objectMapper.readTree(response.body());

                if (errorJson.has("error")) {
                    message = errorJson.get("error").asText();
                }
            } catch (Exception ignored) {
                // Keep the original response body.
            }

            throw new IllegalStateException(
                    "OnlineCompiler API returned HTTP "
                            + response.statusCode()
                            + ": "
                            + message
            );
        }

        JsonNode result =
                objectMapper.readTree(response.body());

        if ("incomplete".equals(
                result.path("verdict").asText()
        )) {
            throw new IllegalStateException(
                    "OnlineCompiler could not start all tests. Please try again."
            );
        }

        return result;
    }

    // =========================================================
    // PARSE API TEST RESULT
    // =========================================================

    private ExecutionResult parseExecutionResult(
            JsonNode item,
            JsonNode response
    ) {

        String verdict =
                item.path("verdict").asText("runtime_error");

        if ("skipped".equals(verdict)) {
            return new ExecutionResult(
                    SubmissionStatus.RUNTIME_ERROR,
                    "",
                    "Test was skipped by the execution provider.",
                    0L,
                    0L,
                    true
            );
        }

        String output =
                item.path("output").asText("");

        String error =
                item.path("error").asText("");

        if ("compilation_error".equals(verdict)
                && (error == null || error.isBlank())) {

            error = response.path("compile_error").asText("");
        }

        SubmissionStatus status = switch (verdict) {

            case "accepted" ->
                    SubmissionStatus.ACCEPTED;

            case "wrong_answer" ->
                    SubmissionStatus.WRONG_ANSWER;

            case "compilation_error" ->
                    SubmissionStatus.COMPILATION_ERROR;

            case "time_limit_exceeded" ->
                    SubmissionStatus.TIME_LIMIT_EXCEEDED;

            case "memory_limit_exceeded" ->
                    SubmissionStatus.MEMORY_LIMIT_EXCEEDED;

            default ->
                    SubmissionStatus.RUNTIME_ERROR;
        };

        if (status == SubmissionStatus.TIME_LIMIT_EXCEEDED
                && (error == null || error.isBlank())) {

            error = "Program execution exceeded "
                    + TIME_LIMIT_SECONDS
                    + " seconds.";
        }

        if (status == SubmissionStatus.MEMORY_LIMIT_EXCEEDED
                && (error == null || error.isBlank())) {

            error = "Memory limit of "
                    + MEMORY_LIMIT_MB
                    + " MB exceeded.";
        }

        if (status == SubmissionStatus.WRONG_ANSWER
                && (error == null || error.isBlank())) {

            error = "Expected output does not match actual output.";
        }

        if (status == SubmissionStatus.RUNTIME_ERROR
                && (error == null || error.isBlank())) {

            error = "Program terminated with a runtime error.";
        }

        if (status == SubmissionStatus.COMPILATION_ERROR
                && (error == null || error.isBlank())) {

            error = "Code compilation failed.";
        }

        long executionTime =
                parseSecondsToMillis(
                        item.path("time").asText("0")
                );

        long memoryUsed =
                parseMemoryToMb(
                        item.path("memory").asText("0")
                );

        return new ExecutionResult(
                status,
                output,
                error,
                executionTime,
                memoryUsed,
                false
        );
    }

    // =========================================================
    // LANGUAGE COMPILER MAPPING
    // =========================================================

    private String getCompilerId(String language) {

        if (language == null) {
            return null;
        }

        return switch (language.trim().toLowerCase(Locale.ROOT)) {

            case "java" ->
                    "openjdk-25";

            case "python" ->
                    "python-3.14";

            case "cpp", "c++" ->
                    "g++-15";

            case "javascript", "js", "node", "nodejs" ->
                    "nodejs-24";

            default ->
                    null;
        };
    }

    // =========================================================
    // TIME AND MEMORY CONVERSION
    // =========================================================

    private long parseSecondsToMillis(String value) {

        try {
            return Math.max(
                    0L,
                    Math.round(Double.parseDouble(value) * 1000.0)
            );
        } catch (Exception e) {
            return 0L;
        }
    }

    private long parseMemoryToMb(String value) {

        try {
            long memoryKb = Long.parseLong(value);
            return Math.max(0L, memoryKb / 1024L);
        } catch (Exception e) {
            return 0L;
        }
    }

    // =========================================================
    // OUTPUT NORMALIZATION
    // =========================================================

    private String normalizeOutput(String output) {

        if (output == null) {
            return "";
        }

        return output
                .replace("\r\n", "\n")
                .replace("\r", "\n")
                .trim()
                .replaceAll("\\s+", " ")
                .replace("True", "true")
                .replace("False", "false");
    }

    // =========================================================
    // NORMAL SUBMISSION UPDATE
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

    private Submission failSubmission(
            Submission submission,
            SubmissionStatus status,
            String message
    ) {

        submission.setErrorMessage(message);

        updateSubmission(
                submission,
                status,
                0L,
                0L
        );

        return submission;
    }

    // =========================================================
    // CONTEST SUBMISSION UPDATE
    // =========================================================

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

    private ContestSubmission failContestSubmission(
            ContestSubmission submission,
            SubmissionStatus status,
            String message
    ) {

        submission.setErrorMessage(message);

        updateContestSubmission(
                submission,
                status,
                0L,
                0L
        );

        return submission;
    }

    // =========================================================
    // SAMPLE ERROR RESPONSE
    // =========================================================

    private RunSampleResponse buildErrorSampleResponse(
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

    // =========================================================
    // FINAL SAMPLE STATUS
    // =========================================================

    private SubmissionStatus determineFinalStatus(
            List<SampleTestCaseResultResponse> results
    ) {

        for (SampleTestCaseResultResponse result : results) {
            if (result.getStatus()
                    == SubmissionStatus.TIME_LIMIT_EXCEEDED) {
                return SubmissionStatus.TIME_LIMIT_EXCEEDED;
            }
        }

        for (SampleTestCaseResultResponse result : results) {
            if (result.getStatus()
                    == SubmissionStatus.MEMORY_LIMIT_EXCEEDED) {
                return SubmissionStatus.MEMORY_LIMIT_EXCEEDED;
            }
        }

        for (SampleTestCaseResultResponse result : results) {
            if (result.getStatus()
                    == SubmissionStatus.COMPILATION_ERROR) {
                return SubmissionStatus.COMPILATION_ERROR;
            }
        }

        for (SampleTestCaseResultResponse result : results) {
            if (result.getStatus()
                    == SubmissionStatus.RUNTIME_ERROR) {
                return SubmissionStatus.RUNTIME_ERROR;
            }
        }

        return SubmissionStatus.WRONG_ANSWER;
    }

    private String determineFinalErrorMessage(
            List<SampleTestCaseResultResponse> results
    ) {

        for (SampleTestCaseResultResponse result : results) {
            if (result.getStatus()
                    != SubmissionStatus.ACCEPTED) {

                return result.getErrorMessage();
            }
        }

        return null;
    }

    // =========================================================
    // EXCEPTION MESSAGE
    // =========================================================

    private String getExceptionMessage(Exception e) {

        if (e == null) {
            return "Unknown execution error.";
        }

        String message = e.getMessage();

        if (message == null || message.isBlank()) {
            return e.toString();
        }

        return message;
    }
}
