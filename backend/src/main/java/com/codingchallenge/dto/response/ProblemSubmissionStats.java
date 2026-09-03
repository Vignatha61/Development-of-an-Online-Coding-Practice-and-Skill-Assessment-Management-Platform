package com.codingchallenge.dto.response;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class ProblemSubmissionStats {

    private Long problemId;

    private Long totalSubmissions;

    private Long acceptedSubmissions;
}