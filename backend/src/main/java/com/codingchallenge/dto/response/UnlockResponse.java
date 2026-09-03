package com.codingchallenge.dto.response;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class UnlockResponse {

    private String type;

    private Integer index;

    private String content;

    private Integer xpRemaining;

    private String message;
}