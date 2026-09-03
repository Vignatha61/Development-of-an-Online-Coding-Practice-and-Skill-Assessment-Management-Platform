package com.codingchallenge.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdminContestManagementRequest {

    // =========================================================
    // CONTEST INFORMATION
    // =========================================================

    @NotBlank(message = "Contest title is required")
    private String title;

    private String description;

    @NotNull(message = "Contest start time is required")
    private LocalDateTime startTime;

    @NotNull(message = "Contest end time is required")
    private LocalDateTime endTime;


    // =========================================================
    // EXISTING PROBLEMS
    // =========================================================

    @Builder.Default
    private List<Long> existingProblemIds =
            new ArrayList<>();


    // =========================================================
    // NEW PROBLEMS
    // =========================================================
    //
    // OPTIONAL.
    //
    // A contest can contain:
    //
    // 1. Only existing problems
    // 2. Only newly created problems
    // 3. Existing + newly created problems
    //
    // =========================================================

    @Builder.Default
    @Valid
    private List<ProblemRequest> newProblems =
            new ArrayList<>();


    // =========================================================
    // VALIDATION
    // =========================================================

    public void validate() {

        if (title == null || title.isBlank()) {

            throw new IllegalArgumentException(
                    "Contest title is required."
            );
        }

        if (startTime == null) {

            throw new IllegalArgumentException(
                    "Contest start time is required."
            );
        }

        if (endTime == null) {

            throw new IllegalArgumentException(
                    "Contest end time is required."
            );
        }

        if (!endTime.isAfter(startTime)) {

            throw new IllegalArgumentException(
                    "Contest end time must be after start time."
            );
        }

        /*
         * IMPORTANT:
         *
         * We intentionally DO NOT require a problem here.
         *
         * The frontend can create a contest first and
         * problems can be attached using existingProblemIds.
         *
         * New problems are also optional.
         */
    }
}