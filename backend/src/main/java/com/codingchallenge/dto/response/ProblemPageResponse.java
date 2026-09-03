package com.codingchallenge.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProblemPageResponse {

    // =========================================================
    // CURRENT PAGE
    // =========================================================

    private List<ProblemResponse> content;


    // =========================================================
    // PAGINATION
    // =========================================================

    private int page;

    private int size;

    private long totalElements;

    private int totalPages;


    // =========================================================
    // PAGE STATE
    // =========================================================

    private boolean first;

    private boolean last;

    private boolean empty;


    // =========================================================
    // SORT
    // =========================================================

    private String sortBy;

    private String sortDirection;
}