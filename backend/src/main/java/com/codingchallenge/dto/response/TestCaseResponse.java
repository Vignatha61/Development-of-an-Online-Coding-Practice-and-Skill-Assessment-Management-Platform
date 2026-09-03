package com.codingchallenge.dto.response;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestCaseResponse {

    private Long id;

    private Long problemId;

    private String input;

    private String expectedOutput;

    private Boolean hidden;

    private Integer orderIndex;

    private Long timeLimit;

    private Long memoryLimit;

    private String explanation;

    private LocalDateTime createdAt;
}