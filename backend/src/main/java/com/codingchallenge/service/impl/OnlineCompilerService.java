
package com.codingchallenge.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.ArrayList;
import java.util.List;


@Service
public class OnlineCompilerService {

    private static final String API_URL =
            "https://api.onlinecompiler.io/api/run-code-sync/";
    private static final String TEST_API_URL =
        "https://api.onlinecompiler.io/api/run-tests/";

    private static final int TIME_LIMIT_SECONDS = 5;
    private static final int MEMORY_LIMIT_MB = 512;

    // Create ObjectMapper directly.
    // No Spring ObjectMapper bean is required.
    private final ObjectMapper objectMapper = new ObjectMapper();

    private final HttpClient httpClient;

    @Value("${ONLINECOMPILER_API_KEY:}")
    private String apiKey;

    public OnlineCompilerService() {
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(15))
                .build();
    }

    public ExecutionResult runCode(
            String language,
            String sourceCode,
            String input
    ) {

        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException(
                    "OnlineCompiler API key is not configured."
            );
        }

        if (language == null || language.isBlank()) {
            throw new IllegalArgumentException(
                    "Programming language is required."
            );
        }

        if (sourceCode == null || sourceCode.isBlank()) {
            throw new IllegalArgumentException(
                    "Source code is required."
            );
        }

        String compiler = getCompilerId(language);

        try {
            Map<String, Object> requestBody =
                    new LinkedHashMap<>();

            requestBody.put("compiler", compiler);
            requestBody.put("code", sourceCode);
            requestBody.put(
                    "input",
                    input == null ? "" : input
            );
            requestBody.put(
                    "time_limit",
                    TIME_LIMIT_SECONDS
            );
            requestBody.put(
                    "memory_limit",
                    MEMORY_LIMIT_MB
            );

            String jsonBody =
                    objectMapper.writeValueAsString(requestBody);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(API_URL))
                    .timeout(Duration.ofSeconds(40))
                    .header("Authorization", apiKey)
                    .header(
                            "Content-Type",
                            "application/json"
                    )
                    .POST(
                            HttpRequest.BodyPublishers.ofString(
                                    jsonBody
                            )
                    )
                    .build();

            HttpResponse<String> response =
                    httpClient.send(
                            request,
                            HttpResponse.BodyHandlers.ofString()
                    );

            if (response.statusCode() < 200
                    || response.statusCode() >= 300) {

                throw new OnlineCompilerException(
                        "OnlineCompiler API returned HTTP "
                                + response.statusCode()
                                + ": "
                                + response.body()
                );
            }

            JsonNode json =
                    objectMapper.readTree(response.body());

            return new ExecutionResult(
                    getText(json, "output"),
                    getText(json, "error"),
                    getText(json, "status"),
                    getInteger(json, "exit_code"),
                    getText(json, "time"),
                    getText(json, "total"),
                    getText(json, "memory"),
                    json.path("truncated").asBoolean(false)
            );

        } catch (InterruptedException e) {

            Thread.currentThread().interrupt();

            throw new OnlineCompilerException(
                    "Code execution was interrupted.",
                    e
            );

        } catch (IOException e) {

            throw new OnlineCompilerException(
                    "Could not communicate with OnlineCompiler API.",
                    e
            );
        }
    }

    public BatchExecutionResult runTests(
        String language,
        String sourceCode,
        List<TestInput> testInputs
) {
    if (apiKey == null || apiKey.isBlank()) {
        throw new IllegalStateException(
                "OnlineCompiler API key is not configured."
        );
    }

    if (language == null || language.isBlank()) {
        throw new IllegalArgumentException(
                "Programming language is required."
        );
    }

    if (sourceCode == null || sourceCode.isBlank()) {
        throw new IllegalArgumentException(
                "Source code is required."
        );
    }

    if (testInputs == null || testInputs.isEmpty()) {
        throw new IllegalArgumentException(
                "At least one test case is required."
        );
    }

    try {
        Map<String, Object> requestBody = new LinkedHashMap<>();

        requestBody.put("compiler", getCompilerId(language));
        requestBody.put("code", sourceCode);
        requestBody.put("time_limit", TIME_LIMIT_SECONDS);
        requestBody.put("memory_limit", MEMORY_LIMIT_MB);
        requestBody.put("checker", "tokens");
        requestBody.put("stop_on_failure", true);

        List<Map<String, Object>> tests = new ArrayList<>();

        for (TestInput test : testInputs) {
            Map<String, Object> testBody = new LinkedHashMap<>();

            testBody.put(
                    "input",
                    test.input() == null ? "" : test.input()
            );
            testBody.put(
                    "expected_output",
                    test.expectedOutput() == null
                            ? ""
                            : test.expectedOutput()
            );
            testBody.put("hidden", test.hidden());

            tests.add(testBody);
        }

        requestBody.put("tests", tests);

        String jsonBody =
                objectMapper.writeValueAsString(requestBody);

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(TEST_API_URL))
                .timeout(Duration.ofSeconds(70))
                .header("Authorization", apiKey)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                .build();

        HttpResponse<String> response = httpClient.send(
                request,
                HttpResponse.BodyHandlers.ofString()
        );

        if (response.statusCode() < 200
                || response.statusCode() >= 300) {
            throw new OnlineCompilerException(
                    "OnlineCompiler API returned HTTP "
                            + response.statusCode()
            );
        }

        JsonNode json = objectMapper.readTree(response.body());

        List<TestResult> results = new ArrayList<>();
        JsonNode resultsNode = json.path("results");

        if (resultsNode.isArray()) {
            for (JsonNode result : resultsNode) {
                results.add(new TestResult(
                        getText(result, "verdict"),
                        result.path("hidden").asBoolean(false),
                        getText(result, "output"),
                        getText(result, "error"),
                        getText(result, "time"),
                        getText(result, "memory"),
                        getInteger(result, "exit_code")
                ));
            }
        }

        return new BatchExecutionResult(
                results,
                getText(json, "compile_error"),
                getText(json, "verdict")
        );

    } catch (InterruptedException e) {
        Thread.currentThread().interrupt();
        throw new OnlineCompilerException(
                "Code execution was interrupted.",
                e
        );

    } catch (IOException e) {
        throw new OnlineCompilerException(
                "Could not communicate with OnlineCompiler API.",
                e
        );
    }
}
    
    private String getCompilerId(String language) {

        return switch (language.trim().toLowerCase()) {

            case "java" ->
                    "openjdk-25";

            case "python" ->
                    "python-3.14";

            case "cpp", "c++" ->
                    "g++-15";

            case "javascript", "js", "node", "nodejs" ->
                    "nodejs-24";

            default -> throw new IllegalArgumentException(
                    "Unsupported programming language: "
                            + language
            );
        };
    }

    private String getText(
            JsonNode json,
            String field
    ) {
        JsonNode value = json.get(field);

        return value == null || value.isNull()
                ? ""
                : value.asText();
    }

    private Integer getInteger(
            JsonNode json,
            String field
    ) {
        JsonNode value = json.get(field);

        return value == null || value.isNull()
                ? null
                : value.asInt();
    }

    public record TestInput(
        String input,
        String expectedOutput,
        boolean hidden
) {
}

public record TestResult(
        String verdict,
        boolean hidden,
        String output,
        String error,
        String executionTime,
        String memory,
        Integer exitCode
) {
}

public record BatchExecutionResult(
        List<TestResult> results,
        String compileError,
        String verdict
) {
}
    
    public record ExecutionResult(
            String output,
            String error,
            String status,
            Integer exitCode,
            String executionTime,
            String totalTime,
            String memory,
            boolean truncated
    ) {
    }

    public static class OnlineCompilerException
            extends RuntimeException {

        public OnlineCompilerException(String message) {
            super(message);
        }

        public OnlineCompilerException(
                String message,
                Throwable cause
        ) {
            super(message, cause);
        }
    }
}
