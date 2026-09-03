package com.codingchallenge.dto.response;

import com.codingchallenge.enums.SubmissionStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SubmissionResultResponse {

    // =========================================================
    // RESULT ID
    // =========================================================

    private Long id;

    // =========================================================
    // SUBMISSION
    // =========================================================

    private Long submissionId;

    // =========================================================
    // TEST CASE
    // =========================================================

    private Long testCaseId;

    private Integer orderIndex;

    private Boolean hidden;

    // =========================================================
    // STATUS
    // =========================================================

    private SubmissionStatus status;

    private Boolean passed;

    // =========================================================
    // PERFORMANCE
    // =========================================================

    private Long executionTime;

    private Long memoryUsed;

    // =========================================================
    // OUTPUT
    // =========================================================
    //
    // IMPORTANT:
    // Hidden test-case values are removed by
    // SubmissionResultServiceImpl before this response
    // is returned to the frontend.
    // =========================================================

    private String expectedOutput;

    private String actualOutput;

    private String errorMessage;
}