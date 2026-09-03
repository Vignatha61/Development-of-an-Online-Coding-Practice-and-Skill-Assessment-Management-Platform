package com.codingchallenge.dto.response;

import com.codingchallenge.enums.SubmissionStatus;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class SubmissionResponse {

    private Long id;

    private String sourceCode;

    private String language;

    private SubmissionStatus status;

    private Long executionTime;

    private Long memoryUsed;

    private Integer totalTestCases;

    private Integer passedTestCases;

    private Integer failedTestCases;

    private String errorMessage;

    private LocalDateTime submittedAt;

    private Long problemId;

    private String problemTitle;

    private Long userId;

    private String username;
}