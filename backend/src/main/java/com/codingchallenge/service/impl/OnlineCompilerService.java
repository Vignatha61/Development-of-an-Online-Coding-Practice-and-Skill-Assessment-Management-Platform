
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

@Service
public class OnlineCompilerService {

    private static final String API_URL =
            "https://api.onlinecompiler.io/api/run-code-sync/";

    private static final int TIME_LIMIT_SECONDS = 5;

    private static final int MEMORY_LIMIT_MB = 512;

    private final ObjectMapper objectMapper;

    private final HttpClient httpClient;

    @Value("${ONLINECOMPILER_API_KEY:}")
    private String apiKey;

    public OnlineCompilerService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;

        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(15))
                .build();
    }

    /**
     * Executes source code using OnlineCompiler.io.
     *
     * @param language  Programming language
     * @param sourceCode Submitted source code
     * @param input     Standard input for the program
     * @return Execution result
     */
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

    /**
     * Converts the platform's language names into
     * OnlineCompiler compiler identifiers.
     */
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

    /**
     * Result returned by OnlineCompiler.io.
     */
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

    /**
     * Exception raised when the external compiler fails.
     */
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
