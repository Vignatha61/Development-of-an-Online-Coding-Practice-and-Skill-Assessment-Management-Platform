package com.codingchallenge.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateTestCaseRequest {


    @NotBlank(message = "Input cannot be empty")
    private String input;


    @NotNull(message = "Expected output is required")
    private String expectedOutput;


    @NotNull(message = "Hidden field is required")
    private Boolean hidden;


    @NotNull(message = "Time limit is required")
    private Integer timeLimit;


    @NotNull(message = "Memory limit is required")
    private Integer memoryLimit;


    private String explanation;


    @NotNull(message = "Order index is required")
    private Integer orderIndex;
}