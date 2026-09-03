package com.codingchallenge.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BulkTestCaseRequest {

    @Valid
    @NotEmpty(
            message = "At least one test case is required"
    )
    private List<TestCaseRequest> testCases;
}