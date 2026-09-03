package com.codingchallenge.dto.response;

import com.codingchallenge.enums.ContestStatus;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdminContestManagementResponse {

    private Long contestId;

    private String title;

    private String description;

    private LocalDateTime startTime;

    private LocalDateTime endTime;

    private ContestStatus status;

    private Long createdById;

    private String createdByUsername;

    private Integer problemCount;

    private Integer participantCount;

    private List<ManagedContestProblemResponse> problems;


    // =========================================================
    // PROBLEM RESPONSE
    // =========================================================

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ManagedContestProblemResponse {

        private Long contestProblemId;

        private Long problemId;

        private String title;

        private String difficulty;

        private String topic;

        private Integer orderIndex;

        private Integer points;

        private boolean newlyCreated;
    }
}