package com.codingchallenge.dto.response;

import com.codingchallenge.enums.SubmissionStatus;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ContestSubmissionResponse {

    private Long id;

    private Long contestId;

    private Long problemId;

    private String problemTitle;

    private String language;

    private SubmissionStatus status;

    private Long executionTime;

    private Long memoryUsed;

    private Integer totalTestCases;

    private Integer passedTestCases;

    private Integer failedTestCases;

    private Integer pointsAwarded;

    private String errorMessage;

    private LocalDateTime submittedAt;

    /*
     * Source code is returned only through
     * authenticated owner-authorized endpoints.
     */
    private String sourceCode;
}