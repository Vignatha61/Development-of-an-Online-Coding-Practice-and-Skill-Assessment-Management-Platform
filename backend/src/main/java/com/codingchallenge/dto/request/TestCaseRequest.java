package com.codingchallenge.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestCaseRequest {

    @NotBlank(message = "Input is required")
    private String input;

    @NotBlank(message = "Expected output is required")
    private String expectedOutput;

    @Builder.Default
    private Boolean hidden = false;

    @NotNull(message = "Order index is required")
    private Integer orderIndex;

    /*
     * Optional.
     * Milliseconds.
     */
    private Long timeLimit;

    /*
     * Optional.
     * MB.
     */
    private Long memoryLimit;

    private String explanation;
}