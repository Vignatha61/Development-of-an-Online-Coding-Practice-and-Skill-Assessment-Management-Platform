package com.codingchallenge.dto.response;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EvaluationResult {

    private boolean accepted;

    private int passedTestCases;

    private int totalTestCases;

    private String finalStatus;
}