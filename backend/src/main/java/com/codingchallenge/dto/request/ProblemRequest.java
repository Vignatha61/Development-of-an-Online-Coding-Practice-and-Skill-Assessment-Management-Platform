package com.codingchallenge.dto.request;

import com.codingchallenge.enums.Difficulty;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProblemRequest {

    @NotBlank(message = "Title is required")
    private String title;

    @NotBlank(message = "Description is required")
    private String description;

    @NotNull(message = "Difficulty is required")
    private Difficulty difficulty;

    @NotBlank(message = "Topic is required")
    private String topic;

    @NotBlank(message = "Tags are required")
    private String tags;

    @NotBlank(message = "Approach is required")
    private String approach;

    @NotBlank(message = "Input format is required")
    private String inputFormat;

    @NotBlank(message = "Output format is required")
    private String outputFormat;

    @NotBlank(message = "Constraints are required")
    private String constraints;

    @NotBlank(message = "Sample input is required")
    private String sampleInput;

    @NotBlank(message = "Sample output is required")
    private String sampleOutput;

    private String javaStarterCode;

    private String pythonStarterCode;

    private String cppStarterCode;

    private String javascriptStarterCode;

    private String hints;

    private String editorial;

    @Min(
            value = 1,
            message = "Editorial unlock attempts must be at least 1"
    )
    private Integer editorialUnlockAttempts;

    @NotEmpty(
            message = "At least one test case is required"
    )
    @Valid
    private List<TestCaseRequest> testCases;
}