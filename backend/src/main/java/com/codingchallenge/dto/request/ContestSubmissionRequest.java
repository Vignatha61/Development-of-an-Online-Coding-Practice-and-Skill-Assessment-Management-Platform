package com.codingchallenge.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ContestSubmissionRequest {

    /*
     * contestId comes from the URL:
     *
     * POST /api/contests/{contestId}/submit
     *
     * Therefore it must NOT be validated here with @NotNull.
     * The controller sets it from the path variable before
     * sending the request to the service.
     */
    private Long contestId;

    @NotNull(message = "Problem ID is required")
    private Long problemId;

    @NotBlank(message = "Source code is required")
    private String sourceCode;

    @NotBlank(message = "Programming language is required")
    private String language;
}