package com.codingchallenge.controller;

import com.codingchallenge.dto.request.BulkTestCaseRequest;
import com.codingchallenge.dto.request.TestCaseRequest;
import com.codingchallenge.dto.request.UpdateTestCaseRequest;
import com.codingchallenge.dto.response.TestCaseResponse;
import com.codingchallenge.service.TestCaseService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/testcases")
@RequiredArgsConstructor
public class TestCaseController {

    private final TestCaseService testCaseService;

    // =========================================================
    // ADMIN - CREATE SINGLE TEST CASE
    // =========================================================

    @PostMapping("/problem/{problemId}")
    @PreAuthorize("hasRole('ADMIN')")
    public TestCaseResponse create(
            @PathVariable Long problemId,
            @Valid @RequestBody TestCaseRequest request
    ) {

        return testCaseService.createTestCase(
                problemId,
                request
        );
    }

    // =========================================================
    // ADMIN - CREATE BULK TEST CASES
    // =========================================================

    @PostMapping("/problem/{problemId}/bulk")
    @PreAuthorize("hasRole('ADMIN')")
    public List<TestCaseResponse> createBulk(
            @PathVariable Long problemId,
            @Valid @RequestBody BulkTestCaseRequest request
    ) {

        return testCaseService.createBulkTestCases(
                problemId,
                request
        );
    }

    // =========================================================
    // PUBLIC - GET VISIBLE TEST CASES ONLY
    // IMPORTANT:
    // Hidden test cases are NEVER returned here.
    // =========================================================

    @GetMapping("/problem/{problemId}")
    public List<TestCaseResponse> getVisibleTestCases(
            @PathVariable Long problemId
    ) {

        return testCaseService.getVisibleTestCases(
                problemId
        );
    }

    // =========================================================
    // ADMIN - GET ALL TEST CASES
    // Includes visible + hidden test cases.
    // =========================================================

    @GetMapping("/problem/{problemId}/all")
    @PreAuthorize("hasRole('ADMIN')")
    public List<TestCaseResponse> getAllTestCases(
            @PathVariable Long problemId
    ) {

        return testCaseService.getProblemTestCases(
                problemId
        );
    }

    // =========================================================
    // ADMIN - UPDATE TEST CASE
    // =========================================================

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public TestCaseResponse update(
            @PathVariable Long id,
            @Valid @RequestBody UpdateTestCaseRequest request
    ) {

        return testCaseService.updateTestCase(
                id,
                request
        );
    }

    // =========================================================
    // ADMIN - DELETE TEST CASE
    // =========================================================

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(
            @PathVariable Long id
    ) {

        testCaseService.deleteTestCase(id);
    }
}