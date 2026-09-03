package com.codingchallenge.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ContestResultsResponse {

    private Long contestId;

    private String contestTitle;

    private String status;

    private Integer totalProblems;

    private Integer solvedProblems;

    private Integer unsolvedProblems;

    private Integer score;

    private Integer maxScore;

    private Long timeTakenSeconds;

    private Long contestDurationSeconds;

    private String timeTaken;

    private String contestDuration;

    private Integer rank;

    private Boolean participated;
}