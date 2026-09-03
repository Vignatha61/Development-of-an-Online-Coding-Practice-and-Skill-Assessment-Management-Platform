package com.codingchallenge.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LeaderboardResponse {

    private Integer rank;

    private Long userId;

    private String username;

    private Integer problemsSolved;

    private Integer totalScore;

    private Double acceptanceRate;

    private Long fastestExecutionTime;

    private String language;

    private String week;
}