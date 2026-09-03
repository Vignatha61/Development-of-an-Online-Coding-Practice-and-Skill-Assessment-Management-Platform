package com.codingchallenge.dto.request;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ContestRequest {

    @NotBlank(
            message = "Contest title is required"
    )
    @Size(
            max = 150,
            message = "Contest title cannot exceed 150 characters"
    )
    private String title;


    private String description;


    @NotNull(
            message = "Start time is required"
    )
    private LocalDateTime startTime;


    @NotNull(
            message = "End time is required"
    )
    private LocalDateTime endTime;


    @NotEmpty(
            message = "At least one problem must be selected"
    )
    private List<Long> problemIds;
}