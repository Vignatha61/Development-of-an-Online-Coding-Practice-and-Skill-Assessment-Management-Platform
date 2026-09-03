package com.codingchallenge.dto.response;

import com.codingchallenge.enums.Difficulty;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProblemResponse {

    // =========================================================
    // BASIC INFORMATION
    // =========================================================

    private Long id;

    private String title;

    private String description;

    private Difficulty difficulty;

    private String topic;

    private String tags;

    private String approach;


    // =========================================================
    // PROBLEM DETAILS
    // =========================================================

    private String inputFormat;

    private String outputFormat;

    private String constraints;

    private String sampleInput;

    private String sampleOutput;


    // =========================================================
    // STARTER CODE
    // =========================================================

    private String javaStarterCode;

    private String pythonStarterCode;

    private String cppStarterCode;

    private String javascriptStarterCode;


    // =========================================================
    // HINT / EDITORIAL
    // =========================================================

    private String hints;

    private String editorial;

    private Integer editorialUnlockAttempts;


    // =========================================================
    // CURRENT USER PROGRESS
    // =========================================================

    private Boolean solved;

    private Boolean attempted;


    // =========================================================
    // GLOBAL PROBLEM STATISTICS
    // =========================================================

    private Integer totalSubmissions;

    private Integer acceptedSubmissions;

    private Double acceptanceRate;
}