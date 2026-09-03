package com.codingchallenge.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class RunSampleRequest {

    @NotNull
    private Long problemId;

    @NotBlank
    private String sourceCode;

    @NotBlank
    private String language;
}