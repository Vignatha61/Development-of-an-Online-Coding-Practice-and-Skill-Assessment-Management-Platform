package com.codingchallenge.dto.response;

import com.codingchallenge.enums.SubmissionStatus;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ContestSubmissionHistoryResponse {

    private Long id;

    private Long contestId;

    private Long problemId;

    private String problemTitle;

    private String language;

    private SubmissionStatus status;

    private Integer pointsAwarded;

    private Long executionTime;

    private Integer passedTestCases;

    private Integer totalTestCases;

    private LocalDateTime submittedAt;
}