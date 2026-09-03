package com.codingchallenge.dto.response;

import com.codingchallenge.enums.SubmissionStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SampleTestCaseResultResponse {

    private Long testCaseId;

    private Integer orderIndex;

    private String input;

    private String expectedOutput;

    private String actualOutput;

    private SubmissionStatus status;

    private Long executionTime;

    private Long memoryUsed;

    private String errorMessage;
}