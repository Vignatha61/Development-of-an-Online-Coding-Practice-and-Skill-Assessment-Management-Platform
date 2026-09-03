package com.codingchallenge.dto.response;

import com.codingchallenge.enums.SubmissionStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RunSampleResponse {

    private SubmissionStatus status;

    private Integer totalTestCases;

    private Integer passedTestCases;

    private Integer failedTestCases;

    private Long executionTime;

    private Long memoryUsed;

    private String errorMessage;

    private List<SampleTestCaseResultResponse> testCases;
}