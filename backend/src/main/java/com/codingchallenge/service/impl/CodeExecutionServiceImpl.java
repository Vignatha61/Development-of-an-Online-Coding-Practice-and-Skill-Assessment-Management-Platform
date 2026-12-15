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

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
public class CodeExecutionServiceImpl implements CodeExecutionService {

    // =========================================================
    // EXECUTION LIMITS
    // =========================================================

    private static final long PROGRAM_TIMEOUT_SECONDS = 5L;

    private static final long DOCKER_OPERATION_TIMEOUT_SECONDS = 30L;

    private static final String MEMORY_LIMIT = "512m";

    // =========================================================
    // MEMORY MARKER
    // =========================================================

    private static final String MEMORY_MARKER =
            "__MEMORY_USAGE_BYTES__=";

    // =========================================================
    // DOCKER IMAGES
    // =========================================================

    private static final String JAVA_IMAGE =
            "eclipse-temurin:17-jdk";

    private static final String PYTHON_IMAGE =
            "python:3.11";

    private static final String CPP_IMAGE =
            "gcc:latest";

    private static final String JAVASCRIPT_IMAGE =
            "node:22";

    // =========================================================
    // REPOSITORIES
    // =========================================================

    private final SubmissionRepository submissionRepository;

    private final ContestSubmissionRepository contestSubmissionRepository;

    private final TestCaseRepository testCaseRepository;

    private final SubmissionResultRepository submissionResultRepository;

    private final OnlineCompilerService onlineCompilerService;

    // =========================================================
    // NORMAL SUBMISSION
    // =========================================================

    @Override
    public Submission executeSubmission(
            Submission submission
    ) {

        submission.setStatus(
                SubmissionStatus.RUNNING
        );

        submission.setErrorMessage(null);

        submission.setExecutionTime(0L);

        submission.setMemoryUsed(0L);

        submission.setTotalTestCases(0);

        submission.setPassedTestCases(0);

        submission.setFailedTestCases(0);

        submissionRepository.save(submission);

        if (submission.getId() != null) {

            submissionResultRepository
                    .deleteBySubmissionId(
                            submission.getId()
                    );
        }

        try {

            if (submission.getLanguage() == null
                    || submission.getLanguage().isBlank()) {

                submission.setErrorMessage(
                        "Programming language was not provided."
                );

                updateSubmission(
                        submission,
                        SubmissionStatus.COMPILATION_ERROR,
                        0L,
                        0L
                );

                return submission;
            }

            if (submission.getSourceCode() == null
                    || submission.getSourceCode().isBlank()) {

                submission.setErrorMessage(
                        "Source code is required."
                );

                updateSubmission(
                        submission,
                        SubmissionStatus.COMPILATION_ERROR,
                        0L,
                        0L
                );

                return submission;
            }

            String language =
                    submission.getLanguage()
                            .trim()
                            .toLowerCase();

            switch (language) {

                case "java" ->
                        executeJava(submission);

                case "python" ->
                        executePython(submission);

                case "cpp",
                     "c++" ->
                        executeCpp(submission);

                case "javascript",
                     "js",
                     "node",
                     "nodejs" ->
                        executeJavaScript(submission);

                default -> {

                    submission.setErrorMessage(
                            "Unsupported programming language: "
                                    + submission.getLanguage()
                    );

                    updateSubmission(
                            submission,
                            SubmissionStatus.COMPILATION_ERROR,
                            0L,
                            0L
                    );
                }
            }

        } catch (Exception e) {

            log.error(
                    "Code execution failed for submission {}",
                    submission.getId(),
                    e
            );

            String error =
                    getExceptionMessage(e);

            submission.setErrorMessage(error);

            updateSubmission(
                    submission,
                    SubmissionStatus.RUNTIME_ERROR,
                    submission.getExecutionTime() == null
                            ? 0L
                            : submission.getExecutionTime(),
                    submission.getMemoryUsed() == null
                            ? 0L
                            : submission.getMemoryUsed()
            );
        }

        return submissionRepository
                .findById(submission.getId())
                .orElse(submission);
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

        submission.setStatus(
                SubmissionStatus.RUNNING
        );

        submission.setErrorMessage(null);

        submission.setExecutionTime(0L);

        submission.setMemoryUsed(0L);

        submission.setTotalTestCases(0);

        submission.setPassedTestCases(0);

        submission.setFailedTestCases(0);

        contestSubmissionRepository.save(submission);

        try {

            // -------------------------------------------------
            // VALIDATE LANGUAGE
            // -------------------------------------------------

            if (submission.getLanguage() == null
                    || submission.getLanguage().isBlank()) {

                submission.setErrorMessage(
                        "Programming language was not provided."
                );

                updateContestSubmission(
                        submission,
                        SubmissionStatus.COMPILATION_ERROR,
                        0L,
                        0L
                );

                return submission;
            }

            // -------------------------------------------------
            // VALIDATE SOURCE CODE
            // -------------------------------------------------

            if (submission.getSourceCode() == null
                    || submission.getSourceCode().isBlank()) {

                submission.setErrorMessage(
                        "Source code is required."
                );

                updateContestSubmission(
                        submission,
                        SubmissionStatus.COMPILATION_ERROR,
                        0L,
                        0L
                );

                return submission;
            }

            // -------------------------------------------------
            // VALIDATE PROBLEM
            // -------------------------------------------------

            if (submission.getProblem() == null
                    || submission.getProblem().getId() == null) {

                submission.setErrorMessage(
                        "Contest problem is required."
                );

                updateContestSubmission(
                        submission,
                        SubmissionStatus.RUNTIME_ERROR,
                        0L,
                        0L
                );

                return submission;
            }

            String language =
                    submission.getLanguage()
                            .trim()
                            .toLowerCase();

            Path directory =
                    Files.createTempDirectory(
                            "coding-contest-"
                    );

            try {

                String image;

                String sourceFile;

                String compileCommand;

                String runCommand;

                // ---------------------------------------------
                // LANGUAGE CONFIGURATION
                // ---------------------------------------------

                switch (language) {

                    case "java" -> {

                        image = JAVA_IMAGE;

                        sourceFile = "Main.java";

                        compileCommand =
                                "javac Main.java";

                        runCommand =
                                "java Main";
                    }

                    case "python" -> {

                        image = PYTHON_IMAGE;

                        sourceFile = "Main.py";

                        compileCommand =
                                "python -B -m py_compile Main.py";

                        runCommand =
                                "python Main.py";
                    }

                    case "cpp",
                         "c++" -> {

                        image = CPP_IMAGE;

                        sourceFile = "Main.cpp";

                        compileCommand =
                                "g++ Main.cpp -o Main";

                        runCommand =
                                "./Main";
                    }

                    case "javascript",
                         "js",
                         "node",
                         "nodejs" -> {

                        image = JAVASCRIPT_IMAGE;

                        sourceFile = "Main.js";

                        compileCommand =
                                "node --check Main.js";

                        runCommand =
                                "node Main.js";
                    }

                    default -> {

                        submission.setErrorMessage(
                                "Unsupported programming language: "
                                        + submission.getLanguage()
                        );

                        updateContestSubmission(
                                submission,
                                SubmissionStatus.COMPILATION_ERROR,
                                0L,
                                0L
                        );

                        return submission;
                    }
                }

                // ---------------------------------------------
                // WRITE SOURCE CODE
                // ---------------------------------------------

                Files.writeString(
                        directory.resolve(sourceFile),
                        submission.getSourceCode(),
                        StandardCharsets.UTF_8
                );

                // ---------------------------------------------
                // COMPILE
                // ---------------------------------------------

                DockerResult compilation =
                        runDocker(
                                image,
                                directory,
                                compileCommand,
                                false
                        );

                if (compilation.timedOut()) {

                    submission.setErrorMessage(
                            "Compilation exceeded "
                                    + PROGRAM_TIMEOUT_SECONDS
                                    + " seconds."
                    );

                    updateContestSubmission(
                            submission,
                            SubmissionStatus.TIME_LIMIT_EXCEEDED,
                            compilation.executionTime(),
                            compilation.memoryUsed()
                    );

                    return submission;
                }

                if (compilation.exitCode() != 0) {

                    submission.setErrorMessage(
                            getBestErrorMessage(
                                    compilation
                            )
                    );

                    updateContestSubmission(
                            submission,
                            SubmissionStatus.COMPILATION_ERROR,
                            compilation.executionTime(),
                            compilation.memoryUsed()
                    );

                    return submission;
                }

                // ---------------------------------------------
                // RUN CONTEST TEST CASES
                // ---------------------------------------------

                runContestTestCases(
                        submission,
                        directory,
                        image,
                        runCommand
                );

            } finally {

                deleteDirectory(directory);
            }

        } catch (Exception e) {

            log.error(
                    "Contest code execution failed for submission {}",
                    submission.getId(),
                    e
            );

            String error =
                    getExceptionMessage(e);

            submission.setErrorMessage(error);

            updateContestSubmission(
                    submission,
                    SubmissionStatus.RUNTIME_ERROR,
                    submission.getExecutionTime() == null
                            ? 0L
                            : submission.getExecutionTime(),
                    submission.getMemoryUsed() == null
                            ? 0L
                            : submission.getMemoryUsed()
            );
        }

        return contestSubmissionRepository
                .findById(submission.getId())
                .orElse(submission);
    }

    // =========================================================
    // RUN CONTEST TEST CASES
    // =========================================================

    private void runContestTestCases(
            ContestSubmission submission,
            Path directory,
            String image,
            String command
    ) throws Exception {

        List<TestCase> testCases =
                testCaseRepository
                        .findByProblemIdOrderByOrderIndexAsc(
                                submission
                                        .getProblem()
                                        .getId()
                        );

        int totalCases =
                testCases.size();

        submission.setTotalTestCases(
                totalCases
        );

        submission.setPassedTestCases(0);

        submission.setFailedTestCases(0);

        submission.setExecutionTime(0L);

        submission.setMemoryUsed(0L);

        submission.setErrorMessage(null);

        contestSubmissionRepository.save(
                submission
        );

        if (testCases.isEmpty()) {

            updateContestSubmission(
                    submission,
                    SubmissionStatus.ACCEPTED,
                    0L,
                    0L
            );

            return;
        }

        long totalExecutionTime = 0L;

        long maximumMemoryUsed = 0L;

        int passedCases = 0;

        int failedCases = 0;

        SubmissionStatus finalStatus =
                SubmissionStatus.ACCEPTED;

        String finalErrorMessage = null;

        for (TestCase testCase : testCases) {

            // ---------------------------------------------
            // INPUT FILE
            // ---------------------------------------------

            Path inputFile =
                    directory.resolve(
                            "input.txt"
                    );

            Files.writeString(
                    inputFile,
                    testCase.getInput() == null
                            ? ""
                            : testCase.getInput(),
                    StandardCharsets.UTF_8
            );

            // ---------------------------------------------
            // EXECUTION
            // ---------------------------------------------

            String executionCommand =
                    command
                            + " < input.txt";

            DockerResult result =
                    runDocker(
                            image,
                            directory,
                            executionCommand,
                            true
                    );

            totalExecutionTime +=
                    result.executionTime();

            maximumMemoryUsed =
                    Math.max(
                            maximumMemoryUsed,
                            result.memoryUsed()
                    );

            String actualOutput =
                    normalizeOutput(
                            result.output()
                    );

            String expectedOutput =
                    normalizeOutput(
                            testCase.getExpectedOutput()
                    );

            SubmissionStatus status;

            String errorMessage = null;

            // ---------------------------------------------
            // TIME LIMIT
            // ---------------------------------------------

            if (result.timedOut()) {

                status =
                        SubmissionStatus.TIME_LIMIT_EXCEEDED;

                errorMessage =
                        "Program execution exceeded "
                                + PROGRAM_TIMEOUT_SECONDS
                                + " seconds.";

            }

            // ---------------------------------------------
            // MEMORY LIMIT
            // ---------------------------------------------

            else if (
                    result.exitCode() == 137
                            || containsMemoryError(
                            result.output()
                    )
                            || containsMemoryError(
                            result.errorOutput()
                    )
            ) {

                status =
                        SubmissionStatus.MEMORY_LIMIT_EXCEEDED;

                errorMessage =
                        "Memory limit of "
                                + MEMORY_LIMIT
                                + " exceeded.";

            }

            // ---------------------------------------------
            // RUNTIME ERROR
            // ---------------------------------------------

            else if (result.exitCode() != 0) {

                status =
                        SubmissionStatus.RUNTIME_ERROR;

                errorMessage =
                        getBestErrorMessage(
                                result
                        );

            }

            // ---------------------------------------------
            // WRONG ANSWER
            // ---------------------------------------------

            else if (
                    !actualOutput.equals(
                            expectedOutput
                    )
            ) {

                status =
                        SubmissionStatus.WRONG_ANSWER;

                errorMessage =
                        "Expected output does not match actual output.";

            }

            // ---------------------------------------------
            // ACCEPTED
            // ---------------------------------------------

            else {

                status =
                        SubmissionStatus.ACCEPTED;
            }

            // ---------------------------------------------
            // COUNTERS
            // ---------------------------------------------

            if (status ==
                    SubmissionStatus.ACCEPTED) {

                passedCases++;

            } else {

                failedCases++;
            }

            // ---------------------------------------------
            // UPDATE CONTEST SUBMISSION
            // ---------------------------------------------

            submission.setPassedTestCases(
                    passedCases
            );

            submission.setFailedTestCases(
                    failedCases
            );

            submission.setExecutionTime(
                    totalExecutionTime
            );

            submission.setMemoryUsed(
                    maximumMemoryUsed
            );

            contestSubmissionRepository.save(
                    submission
            );

            // ---------------------------------------------
            // STOP AT FIRST FAILURE
            // ---------------------------------------------

            if (status !=
                    SubmissionStatus.ACCEPTED) {

                finalStatus = status;

                finalErrorMessage =
                        errorMessage;

                break;
            }
        }

        // ---------------------------------------------
        // FINAL RESULT
        // ---------------------------------------------

        submission.setErrorMessage(
                finalErrorMessage
        );

        updateContestSubmission(
                submission,
                finalStatus,
                totalExecutionTime,
                maximumMemoryUsed
        );
    }

    // =========================================================
    // JAVA EXECUTION
    // =========================================================

    private void executeJava(
            Submission submission
    ) throws Exception {

        Path directory =
                Files.createTempDirectory(
                        "coding-java-"
                );

        try {

            Files.writeString(
                    directory.resolve("Main.java"),
                    submission.getSourceCode(),
                    StandardCharsets.UTF_8
            );

            DockerResult compilation =
                    runDocker(
                            JAVA_IMAGE,
                            directory,
                            "javac Main.java",
                            false
                    );

            if (compilation.timedOut()) {

                submission.setErrorMessage(
                        "Compilation exceeded "
                                + PROGRAM_TIMEOUT_SECONDS
                                + " seconds."
                );

                updateSubmission(
                        submission,
                        SubmissionStatus.TIME_LIMIT_EXCEEDED,
                        compilation.executionTime(),
                        compilation.memoryUsed()
                );

                return;
            }

            if (compilation.exitCode() != 0) {

                submission.setErrorMessage(
                        getBestErrorMessage(
                                compilation
                        )
                );

                updateSubmission(
                        submission,
                        SubmissionStatus.COMPILATION_ERROR,
                        compilation.executionTime(),
                        compilation.memoryUsed()
                );

                return;
            }

            runTestCases(
                    submission,
                    directory,
                    JAVA_IMAGE,
                    "java Main"
            );

        } finally {

            deleteDirectory(directory);
        }
    }

    // =========================================================
    // PYTHON EXECUTION
    // =========================================================

    private void executePython(
            Submission submission
    ) throws Exception {

        Path directory =
                Files.createTempDirectory(
                        "coding-python-"
                );

        try {

            Files.writeString(
                    directory.resolve("Main.py"),
                    submission.getSourceCode(),
                    StandardCharsets.UTF_8
            );

            DockerResult compilation =
                    runDocker(
                            PYTHON_IMAGE,
                            directory,
                            "python -B -m py_compile Main.py",
                            false
                    );

            if (compilation.timedOut()) {

                submission.setErrorMessage(
                        "Compilation exceeded "
                                + PROGRAM_TIMEOUT_SECONDS
                                + " seconds."
                );

                updateSubmission(
                        submission,
                        SubmissionStatus.TIME_LIMIT_EXCEEDED,
                        compilation.executionTime(),
                        compilation.memoryUsed()
                );

                return;
            }

            if (compilation.exitCode() != 0) {

                submission.setErrorMessage(
                        getBestErrorMessage(
                                compilation
                        )
                );

                updateSubmission(
                        submission,
                        SubmissionStatus.COMPILATION_ERROR,
                        compilation.executionTime(),
                        compilation.memoryUsed()
                );

                return;
            }

            runTestCases(
                    submission,
                    directory,
                    PYTHON_IMAGE,
                    "python Main.py"
            );

        } finally {

            deleteDirectory(directory);
        }
    }

    // =========================================================
    // C++ EXECUTION
    // =========================================================

    private void executeCpp(
            Submission submission
    ) throws Exception {

        Path directory =
                Files.createTempDirectory(
                        "coding-cpp-"
                );

        try {

            Files.writeString(
                    directory.resolve("Main.cpp"),
                    submission.getSourceCode(),
                    StandardCharsets.UTF_8
            );

            DockerResult compilation =
                    runDocker(
                            CPP_IMAGE,
                            directory,
                            "g++ Main.cpp -o Main",
                            false
                    );

            if (compilation.timedOut()) {

                submission.setErrorMessage(
                        "Compilation exceeded "
                                + PROGRAM_TIMEOUT_SECONDS
                                + " seconds."
                );

                updateSubmission(
                        submission,
                        SubmissionStatus.TIME_LIMIT_EXCEEDED,
                        compilation.executionTime(),
                        compilation.memoryUsed()
                );

                return;
            }

            if (compilation.exitCode() != 0) {

                submission.setErrorMessage(
                        getBestErrorMessage(
                                compilation
                        )
                );

                updateSubmission(
                        submission,
                        SubmissionStatus.COMPILATION_ERROR,
                        compilation.executionTime(),
                        compilation.memoryUsed()
                );

                return;
            }

            runTestCases(
                    submission,
                    directory,
                    CPP_IMAGE,
                    "./Main"
            );

        } finally {

            deleteDirectory(directory);
        }
    }

    // =========================================================
    // JAVASCRIPT EXECUTION
    // =========================================================

    private void executeJavaScript(
            Submission submission
    ) throws Exception {

        Path directory =
                Files.createTempDirectory(
                        "coding-javascript-"
                );

        try {

            Files.writeString(
                    directory.resolve("Main.js"),
                    submission.getSourceCode(),
                    StandardCharsets.UTF_8
            );

            DockerResult syntaxCheck =
                    runDocker(
                            JAVASCRIPT_IMAGE,
                            directory,
                            "node --check Main.js",
                            false
                    );

            if (syntaxCheck.timedOut()) {

                submission.setErrorMessage(
                        "Compilation exceeded "
                                + PROGRAM_TIMEOUT_SECONDS
                                + " seconds."
                );

                updateSubmission(
                        submission,
                        SubmissionStatus.TIME_LIMIT_EXCEEDED,
                        syntaxCheck.executionTime(),
                        syntaxCheck.memoryUsed()
                );

                return;
            }

            if (syntaxCheck.exitCode() != 0) {

                submission.setErrorMessage(
                        getBestErrorMessage(
                                syntaxCheck
                        )
                );

                updateSubmission(
                        submission,
                        SubmissionStatus.COMPILATION_ERROR,
                        syntaxCheck.executionTime(),
                        syntaxCheck.memoryUsed()
                );

                return;
            }

            runTestCases(
                    submission,
                    directory,
                    JAVASCRIPT_IMAGE,
                    "node Main.js"
            );

        } finally {

            deleteDirectory(directory);
        }
    }

    // =========================================================
    // NORMAL SUBMISSION TEST CASES
    // =========================================================

    private void runTestCases(
            Submission submission,
            Path directory,
            String image,
            String command
    ) throws Exception {

        List<TestCase> testCases =
                testCaseRepository
                        .findByProblemIdOrderByOrderIndexAsc(
                                submission
                                        .getProblem()
                                        .getId()
                        );

        int totalCases =
                testCases.size();

        submission.setTotalTestCases(
                totalCases
        );

        submission.setPassedTestCases(0);

        submission.setFailedTestCases(0);

        submission.setExecutionTime(0L);

        submission.setMemoryUsed(0L);

        submission.setErrorMessage(null);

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

        long totalExecutionTime = 0L;

        long maximumMemoryUsed = 0L;

        int passedCases = 0;

        int failedCases = 0;

        SubmissionStatus finalStatus =
                SubmissionStatus.ACCEPTED;

        String finalErrorMessage = null;

        for (TestCase testCase : testCases) {

            Path inputFile =
                    directory.resolve(
                            "input.txt"
                    );

            Files.writeString(
                    inputFile,
                    testCase.getInput() == null
                            ? ""
                            : testCase.getInput(),
                    StandardCharsets.UTF_8
            );

            String executionCommand =
                    command
                            + " < input.txt";

            DockerResult result =
                    runDocker(
                            image,
                            directory,
                            executionCommand,
                            true
                    );

            totalExecutionTime +=
                    result.executionTime();

            maximumMemoryUsed =
                    Math.max(
                            maximumMemoryUsed,
                            result.memoryUsed()
                    );

            String actualOutput =
                    normalizeOutput(
                            result.output()
                    );

            String expectedOutput =
                    normalizeOutput(
                            testCase.getExpectedOutput()
                    );

            SubmissionStatus status;

            String errorMessage = null;

            if (result.timedOut()) {

                status =
                        SubmissionStatus.TIME_LIMIT_EXCEEDED;

                errorMessage =
                        "Program execution exceeded "
                                + PROGRAM_TIMEOUT_SECONDS
                                + " seconds.";

            } else if (
                    result.exitCode() == 137
                            || containsMemoryError(
                            result.output()
                    )
                            || containsMemoryError(
                            result.errorOutput()
                    )
            ) {

                status =
                        SubmissionStatus.MEMORY_LIMIT_EXCEEDED;

                errorMessage =
                        "Memory limit of "
                                + MEMORY_LIMIT
                                + " exceeded.";

            } else if (result.exitCode() != 0) {

                status =
                        SubmissionStatus.RUNTIME_ERROR;

                errorMessage =
                        getBestErrorMessage(
                                result
                        );

            } else if (
                    !actualOutput.equals(
                            expectedOutput
                    )
            ) {

                status =
                        SubmissionStatus.WRONG_ANSWER;

                errorMessage =
                        "Expected output does not match actual output.";

            } else {

                status =
                        SubmissionStatus.ACCEPTED;
            }

            if (status ==
                    SubmissionStatus.ACCEPTED) {

                passedCases++;

            } else {

                failedCases++;
            }

            SubmissionResult submissionResult =
                    SubmissionResult.builder()
                            .submission(submission)
                            .testCase(testCase)
                            .status(status)
                            .executionTime(
                                    result.executionTime()
                            )
                            .memoryUsed(
                                    result.memoryUsed()
                            )
                            .actualOutput(
                                    actualOutput
                            )
                            .errorMessage(
                                    errorMessage
                            )
                            .build();

            submissionResultRepository.save(
                    submissionResult
            );

            submission.setPassedTestCases(
                    passedCases
            );

            submission.setFailedTestCases(
                    failedCases
            );

            submission.setExecutionTime(
                    totalExecutionTime
            );

            submission.setMemoryUsed(
                    maximumMemoryUsed
            );

            submissionRepository.save(
                    submission
            );

            if (status !=
                    SubmissionStatus.ACCEPTED) {

                finalStatus = status;

                finalErrorMessage =
                        errorMessage;

                break;
            }
        }

        submission.setErrorMessage(
                finalErrorMessage
        );

        updateSubmission(
                submission,
                finalStatus,
                totalExecutionTime,
                maximumMemoryUsed
        );
    }

    // =========================================================
    // RUN SAMPLE TEST CASES
    // =========================================================

    @Override
    public RunSampleResponse runSampleTests(
            Long problemId,
            String sourceCode,
            String language
    ) {

        List<SampleTestCaseResultResponse> results =
                new ArrayList<>();

        long totalExecutionTime = 0L;

        long maximumMemoryUsed = 0L;

        int passedCases = 0;

        int failedCases = 0;

        Path directory = null;

        try {

            if (problemId == null) {

                return buildErrorSampleResponse(
                        SubmissionStatus.RUNTIME_ERROR,
                        "Problem ID is required."
                );
            }

            if (sourceCode == null
                    || sourceCode.isBlank()) {

                return buildErrorSampleResponse(
                        SubmissionStatus.COMPILATION_ERROR,
                        "Source code is required."
                );
            }

            if (language == null
                    || language.isBlank()) {

                return buildErrorSampleResponse(
                        SubmissionStatus.COMPILATION_ERROR,
                        "Programming language was not provided."
                );
            }

            List<TestCase> testCases =
                    testCaseRepository
                            .findByProblemIdAndHiddenFalseOrderByOrderIndexAsc(
                                    problemId
                            );

            if (testCases.isEmpty()) {

                return RunSampleResponse.builder()
                        .status(
                                SubmissionStatus.ACCEPTED
                        )
                        .totalTestCases(0)
                        .passedTestCases(0)
                        .failedTestCases(0)
                        .executionTime(0L)
                        .memoryUsed(0L)
                        .errorMessage(null)
                        .testCases(results)
                        .build();
            }

            directory =
                    Files.createTempDirectory(
                            "coding-samples-"
                    );

            String normalizedLanguage =
                    language
                            .trim()
                            .toLowerCase();

            String image;

            String compileCommand;

            String runCommand;

            switch (normalizedLanguage) {

                case "java" -> {

                    image = JAVA_IMAGE;

                    Files.writeString(
                            directory.resolve("Main.java"),
                            sourceCode,
                            StandardCharsets.UTF_8
                    );

                    compileCommand =
                            "javac Main.java";

                    runCommand =
                            "java Main";
                }

                case "python" -> {

                    image = PYTHON_IMAGE;

                    Files.writeString(
                            directory.resolve("Main.py"),
                            sourceCode,
                            StandardCharsets.UTF_8
                    );

                    compileCommand =
                            "python -B -m py_compile Main.py";

                    runCommand =
                            "python Main.py";
                }

                case "cpp",
                     "c++" -> {

                    image = CPP_IMAGE;

                    Files.writeString(
                            directory.resolve("Main.cpp"),
                            sourceCode,
                            StandardCharsets.UTF_8
                    );

                    compileCommand =
                            "g++ Main.cpp -o Main";

                    runCommand =
                            "./Main";
                }

                case "javascript",
                     "js",
                     "node",
                     "nodejs" -> {

                    image = JAVASCRIPT_IMAGE;

                    Files.writeString(
                            directory.resolve("Main.js"),
                            sourceCode,
                            StandardCharsets.UTF_8
                    );

                    compileCommand =
                            "node --check Main.js";

                    runCommand =
                            "node Main.js";
                }

                default -> {

                    return buildErrorSampleResponse(
                            SubmissionStatus.COMPILATION_ERROR,
                            "Unsupported programming language: "
                                    + language
                    );
                }
            }

            DockerResult compilation =
                    runDocker(
                            image,
                            directory,
                            compileCommand,
                            false
                    );

            totalExecutionTime +=
                    compilation.executionTime();

            maximumMemoryUsed =
                    Math.max(
                            maximumMemoryUsed,
                            compilation.memoryUsed()
                    );

            if (compilation.timedOut()) {

                return RunSampleResponse.builder()
                        .status(
                                SubmissionStatus.TIME_LIMIT_EXCEEDED
                        )
                        .totalTestCases(
                                testCases.size()
                        )
                        .passedTestCases(0)
                        .failedTestCases(
                                testCases.size()
                        )
                        .executionTime(
                                totalExecutionTime
                        )
                        .memoryUsed(
                                maximumMemoryUsed
                        )
                        .errorMessage(
                                "Compilation exceeded "
                                        + PROGRAM_TIMEOUT_SECONDS
                                        + " seconds."
                        )
                        .testCases(results)
                        .build();
            }

            if (compilation.exitCode() != 0) {

                return RunSampleResponse.builder()
                        .status(
                                SubmissionStatus.COMPILATION_ERROR
                        )
                        .totalTestCases(
                                testCases.size()
                        )
                        .passedTestCases(0)
                        .failedTestCases(
                                testCases.size()
                        )
                        .executionTime(
                                totalExecutionTime
                        )
                        .memoryUsed(
                                maximumMemoryUsed
                        )
                        .errorMessage(
                                getBestErrorMessage(
                                        compilation
                                )
                        )
                        .testCases(results)
                        .build();
            }

            for (TestCase testCase : testCases) {

                Path inputFile =
                        directory.resolve(
                                "input.txt"
                        );

                Files.writeString(
                        inputFile,
                        testCase.getInput() == null
                                ? ""
                                : testCase.getInput(),
                        StandardCharsets.UTF_8
                );

                String executionCommand =
                        runCommand
                                + " < input.txt";

                DockerResult result =
                        runDocker(
                                image,
                                directory,
                                executionCommand,
                                true
                        );

                totalExecutionTime +=
                        result.executionTime();

                maximumMemoryUsed =
                        Math.max(
                                maximumMemoryUsed,
                                result.memoryUsed()
                        );

                String actualOutput =
                        normalizeOutput(
                                result.output()
                        );

                String expectedOutput =
                        normalizeOutput(
                                testCase.getExpectedOutput()
                        );

                SubmissionStatus status;

                String errorMessage = null;

                if (result.timedOut()) {

                    status =
                            SubmissionStatus.TIME_LIMIT_EXCEEDED;

                    errorMessage =
                            "Program execution exceeded "
                                    + PROGRAM_TIMEOUT_SECONDS
                                    + " seconds.";

                } else if (
                        result.exitCode() == 137
                                || containsMemoryError(
                                result.output()
                        )
                                || containsMemoryError(
                                result.errorOutput()
                        )
                ) {

                    status =
                            SubmissionStatus.MEMORY_LIMIT_EXCEEDED;

                    errorMessage =
                            "Memory limit of "
                                    + MEMORY_LIMIT
                                    + " exceeded.";

                } else if (result.exitCode() != 0) {

                    status =
                            SubmissionStatus.RUNTIME_ERROR;

                    errorMessage =
                            getBestErrorMessage(
                                    result
                            );

                } else if (
                        !actualOutput.equals(
                                expectedOutput
                        )
                ) {

                    status =
                            SubmissionStatus.WRONG_ANSWER;

                    errorMessage =
                            "Expected output does not match actual output.";

                } else {

                    status =
                            SubmissionStatus.ACCEPTED;
                }

                if (status ==
                        SubmissionStatus.ACCEPTED) {

                    passedCases++;

                } else {

                    failedCases++;
                }

                results.add(
                        SampleTestCaseResultResponse.builder()
                                .testCaseId(
                                        testCase.getId()
                                )
                                .orderIndex(
                                        testCase.getOrderIndex()
                                )
                                .input(
                                        testCase.getInput()
                                )
                                .expectedOutput(
                                        testCase.getExpectedOutput()
                                )
                                .actualOutput(
                                        actualOutput
                                )
                                .status(
                                        status
                                )
                                .executionTime(
                                        result.executionTime()
                                )
                                .memoryUsed(
                                        result.memoryUsed()
                                )
                                .errorMessage(
                                        errorMessage
                                )
                                .build()
                );
            }

            SubmissionStatus finalStatus;

            String finalErrorMessage = null;

            if (failedCases == 0) {

                finalStatus =
                        SubmissionStatus.ACCEPTED;

            } else {

                finalStatus =
                        determineFinalStatus(
                                results
                        );

                finalErrorMessage =
                        determineFinalErrorMessage(
                                results
                        );
            }

            return RunSampleResponse.builder()
                    .status(finalStatus)
                    .totalTestCases(
                            testCases.size()
                    )
                    .passedTestCases(
                            passedCases
                    )
                    .failedTestCases(
                            failedCases
                    )
                    .executionTime(
                            totalExecutionTime
                    )
                    .memoryUsed(
                            maximumMemoryUsed
                    )
                    .errorMessage(
                            finalErrorMessage
                    )
                    .testCases(results)
                    .build();

        } catch (Exception e) {

            log.error(
                    "Sample execution failed for problem {}",
                    problemId,
                    e
            );

            String error =
                    getExceptionMessage(e);

            return RunSampleResponse.builder()
                    .status(
                            SubmissionStatus.RUNTIME_ERROR
                    )
                    .totalTestCases(
                            results.size()
                    )
                    .passedTestCases(
                            passedCases
                    )
                    .failedTestCases(
                            failedCases
                    )
                    .executionTime(
                            totalExecutionTime
                    )
                    .memoryUsed(
                            maximumMemoryUsed
                    )
                    .errorMessage(error)
                    .testCases(results)
                    .build();

        } finally {

            deleteDirectory(directory);
        }
    }

    // =========================================================
    // DOCKER EXECUTION
    // =========================================================

    private DockerResult runDocker(
            String image,
            Path directory,
            String command,
            boolean enforceProgramTimeout
    ) throws Exception {

        long start =
                System.currentTimeMillis();

        String stderrFile =
                "stderr.txt";

        String dockerCommand;

        if (enforceProgramTimeout) {

            dockerCommand =
                    "timeout --signal=KILL "
                            + PROGRAM_TIMEOUT_SECONDS
                            + "s "
                            + command
                            + " 2>"
                            + stderrFile
                            + "; "
                            + "EXIT_CODE=$?; "
                            + "MEMORY_BYTES=$(cat /sys/fs/cgroup/memory.peak 2>/dev/null || "
                            + "cat /sys/fs/cgroup/memory/memory.max_usage_in_bytes 2>/dev/null || echo 0); "
                            + "echo '"
                            + MEMORY_MARKER
                            + "'$MEMORY_BYTES; "
                            + "exit $EXIT_CODE";

        } else {

            dockerCommand =
                    command
                            + " 2>"
                            + stderrFile
                            + "; "
                            + "EXIT_CODE=$?; "
                            + "MEMORY_BYTES=$(cat /sys/fs/cgroup/memory.peak 2>/dev/null || "
                            + "cat /sys/fs/cgroup/memory/memory.max_usage_in_bytes 2>/dev/null || echo 0); "
                            + "echo '"
                            + MEMORY_MARKER
                            + "'$MEMORY_BYTES; "
                            + "exit $EXIT_CODE";
        }

        ProcessBuilder processBuilder =
                new ProcessBuilder(
                        "docker",
                        "run",
                        "--rm",
                        "--network",
                        "none",
                        "--memory",
                        MEMORY_LIMIT,
                        "--memory-swap",
                        MEMORY_LIMIT,
                        "--cpus",
                        "1",
                        "--pids-limit",
                        "64",
                        "--security-opt",
                        "no-new-privileges",
                        "--read-only",
                        "-v",
                        directory.toAbsolutePath()
                                + ":/app",
                        "-w",
                        "/app",
                        "--entrypoint",
                        "sh",
                        image,
                        "-c",
                        dockerCommand
                );

        processBuilder.redirectErrorStream(false);

        Process process =
                processBuilder.start();

        process.getOutputStream().close();

        boolean finished =
                process.waitFor(
                        DOCKER_OPERATION_TIMEOUT_SECONDS,
                        TimeUnit.SECONDS
                );

        long executionTime =
                System.currentTimeMillis()
                        - start;

        if (!finished) {

            process.destroyForcibly();

            return new DockerResult(
                    -1,
                    executionTime,
                    true,
                    "",
                    "Docker execution timed out.",
                    0L
            );
        }

        String rawOutput =
                readOutput(
                        process.getInputStream()
                );

        String processError =
                readOutput(
                        process.getErrorStream()
                );

        int exitCode =
                process.exitValue();

        Path stderrPath =
                directory.resolve(
                        stderrFile
                );

        String fileError = "";

        if (Files.exists(stderrPath)) {

            try {

                fileError =
                        Files.readString(
                                stderrPath,
                                StandardCharsets.UTF_8
                        );

            } catch (Exception e) {

                log.warn(
                        "Unable to read stderr file",
                        e
                );
            }
        }

        String combinedError =
                combineErrors(
                        processError,
                        fileError
                );

        long memoryUsed =
                extractMemoryUsage(
                        rawOutput
                );

        String cleanedOutput =
                removeMemoryMarker(
                        rawOutput
                );

        boolean timedOut =
                exitCode == 124;

        return new DockerResult(
                exitCode,
                executionTime,
                timedOut,
                cleanedOutput.trim(),
                combinedError.trim(),
                memoryUsed
        );
    }

    // =========================================================
    // READ OUTPUT
    // =========================================================

    private String readOutput(
            InputStream inputStream
    ) throws IOException {

        try (InputStream stream =
                     inputStream) {

            return new String(
                    stream.readAllBytes(),
                    StandardCharsets.UTF_8
            );
        }
    }

    // =========================================================
    // ERROR COMBINATION
    // =========================================================

    private String combineErrors(
            String first,
            String second
    ) {

        String a =
                first == null
                        ? ""
                        : first.trim();

        String b =
                second == null
                        ? ""
                        : second.trim();

        if (a.isBlank()) {
            return b;
        }

        if (b.isBlank()) {
            return a;
        }

        if (a.equals(b)) {
            return a;
        }

        return a + "\n" + b;
    }

    // =========================================================
    // BEST ERROR MESSAGE
    // =========================================================

    private String getBestErrorMessage(
            DockerResult result
    ) {

        if (result == null) {

            return "Unknown execution error.";
        }

        if (result.errorOutput() != null
                && !result.errorOutput().isBlank()) {

            return result.errorOutput().trim();
        }

        if (result.output() != null
                && !result.output().isBlank()) {

            return result.output().trim();
        }

        return "Unknown execution error.";
    }

    // =========================================================
    // EXCEPTION MESSAGE
    // =========================================================

    private String getExceptionMessage(
            Exception e
    ) {

        if (e == null) {
            return "Unknown execution error.";
        }

        String message =
                e.getMessage();

        if (message == null
                || message.isBlank()) {

            return e.toString();
        }

        return message;
    }

    // =========================================================
    // MEMORY ERROR
    // =========================================================

    private boolean containsMemoryError(
            String output
    ) {

        if (output == null) {
            return false;
        }

        String value =
                output.toLowerCase();

        return value.contains(
                "outofmemoryerror"
        )
                || value.contains(
                "java heap space"
        )
                || value.contains(
                "memoryerror"
        )
                || value.contains(
                "cannot allocate memory"
        )
                || value.contains(
                "bad_alloc"
        );
    }

    // =========================================================
    // EXTRACT MEMORY
    // =========================================================

    private long extractMemoryUsage(
            String output
    ) {

        if (output == null
                || output.isBlank()) {

            return 0L;
        }

        try {

            int index =
                    output.lastIndexOf(
                            MEMORY_MARKER
                    );

            if (index == -1) {
                return 0L;
            }

            String value =
                    output.substring(
                                    index
                                            + MEMORY_MARKER.length()
                            )
                            .trim()
                            .split("\\s+")[0];

            long bytes =
                    Long.parseLong(value);

            return bytes /
                    (1024L * 1024L);

        } catch (Exception e) {

            return 0L;
        }
    }

    // =========================================================
    // REMOVE MEMORY MARKER
    // =========================================================

    private String removeMemoryMarker(
            String output
    ) {

        if (output == null) {
            return "";
        }

        int index =
                output.lastIndexOf(
                        MEMORY_MARKER
                );

        if (index == -1) {
            return output;
        }

        return output
                .substring(
                        0,
                        index
                )
                .trim();
    }

    // =========================================================
    // NORMALIZE OUTPUT
    // =========================================================

    private String normalizeOutput(
            String output
    ) {

        if (output == null) {
            return "";
        }

        return output
                .replace(
                        "\r\n",
                        "\n"
                )
                .replace(
                        "\r",
                        "\n"
                )
                .trim()
                .replaceAll(
                        "\\s+",
                        " "
                )
                .replace(
                        "True",
                        "true"
                )
                .replace(
                        "False",
                        "false"
                );
    }

    // =========================================================
    // UPDATE NORMAL SUBMISSION
    // =========================================================

    private void updateSubmission(
            Submission submission,
            SubmissionStatus status,
            long executionTime,
            long memoryUsed
    ) {

        submission.setStatus(status);

        submission.setExecutionTime(
                Math.max(
                        executionTime,
                        0L
                )
        );

        submission.setMemoryUsed(
                Math.max(
                        memoryUsed,
                        0L
                )
        );

        if (submission.getTotalTestCases() == null) {
            submission.setTotalTestCases(0);
        }

        if (submission.getPassedTestCases() == null) {
            submission.setPassedTestCases(0);
        }

        if (submission.getFailedTestCases() == null) {
            submission.setFailedTestCases(0);
        }

        submissionRepository.save(
                submission
        );
    }

    // =========================================================
    // UPDATE CONTEST SUBMISSION
    // =========================================================

    private void updateContestSubmission(
            ContestSubmission submission,
            SubmissionStatus status,
            long executionTime,
            long memoryUsed
    ) {

        submission.setStatus(status);

        submission.setExecutionTime(
                Math.max(
                        executionTime,
                        0L
                )
        );

        submission.setMemoryUsed(
                Math.max(
                        memoryUsed,
                        0L
                )
        );

        if (submission.getTotalTestCases() == null) {
            submission.setTotalTestCases(0);
        }

        if (submission.getPassedTestCases() == null) {
            submission.setPassedTestCases(0);
        }

        if (submission.getFailedTestCases() == null) {
            submission.setFailedTestCases(0);
        }

        contestSubmissionRepository.save(
                submission
        );
    }

    // =========================================================
    // SAMPLE ERROR RESPONSE
    // =========================================================

    private RunSampleResponse buildErrorSampleResponse(
            SubmissionStatus status,
            String errorMessage
    ) {

        return RunSampleResponse.builder()
                .status(status)
                .totalTestCases(0)
                .passedTestCases(0)
                .failedTestCases(0)
                .executionTime(0L)
                .memoryUsed(0L)
                .errorMessage(errorMessage)
                .testCases(
                        new ArrayList<>()
                )
                .build();
    }

    // =========================================================
    // FINAL SAMPLE STATUS
    // =========================================================

    private SubmissionStatus determineFinalStatus(
            List<SampleTestCaseResultResponse> results
    ) {

        for (SampleTestCaseResultResponse result :
                results) {

            if (result.getStatus()
                    == SubmissionStatus.TIME_LIMIT_EXCEEDED) {

                return SubmissionStatus.TIME_LIMIT_EXCEEDED;
            }
        }

        for (SampleTestCaseResultResponse result :
                results) {

            if (result.getStatus()
                    == SubmissionStatus.MEMORY_LIMIT_EXCEEDED) {

                return SubmissionStatus.MEMORY_LIMIT_EXCEEDED;
            }
        }

        for (SampleTestCaseResultResponse result :
                results) {

            if (result.getStatus()
                    == SubmissionStatus.RUNTIME_ERROR) {

                return SubmissionStatus.RUNTIME_ERROR;
            }
        }

        return SubmissionStatus.WRONG_ANSWER;
    }

    // =========================================================
    // FINAL SAMPLE ERROR
    // =========================================================

    private String determineFinalErrorMessage(
            List<SampleTestCaseResultResponse> results
    ) {

        for (SampleTestCaseResultResponse result :
                results) {

            if (result.getErrorMessage() != null
                    && !result.getErrorMessage().isBlank()) {

                return result.getErrorMessage();
            }
        }

        return null;
    }

    // =========================================================
    // DELETE TEMP DIRECTORY
    // =========================================================

    private void deleteDirectory(
            Path directory
    ) {

        try {

            if (directory == null
                    || !Files.exists(directory)) {

                return;
            }

            try (var paths =
                         Files.walk(directory)) {

                paths
                        .sorted(
                                Comparator.reverseOrder()
                        )
                        .forEach(
                                path -> {

                                    try {

                                        Files.deleteIfExists(
                                                path
                                        );

                                    } catch (IOException ignored) {
                                    }
                                }
                        );
            }

        } catch (IOException ignored) {
        }
    }

    // =========================================================
    // DOCKER RESULT
    // =========================================================

    private record DockerResult(
            int exitCode,
            long executionTime,
            boolean timedOut,
            String output,
            String errorOutput,
            long memoryUsed
    ) {
    }
}
