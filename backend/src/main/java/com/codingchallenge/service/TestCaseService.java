package com.codingchallenge.service;

import com.codingchallenge.dto.request.BulkTestCaseRequest;
import com.codingchallenge.dto.request.TestCaseRequest;
import com.codingchallenge.dto.request.UpdateTestCaseRequest;
import com.codingchallenge.dto.response.TestCaseResponse;

import java.util.List;

public interface TestCaseService {

    // =========================================================
    // ADMIN
    // =========================================================

    TestCaseResponse createTestCase(
            Long problemId,
            TestCaseRequest request
    );

    List<TestCaseResponse> createBulkTestCases(
            Long problemId,
            BulkTestCaseRequest request
    );

    // =========================================================
    // ADMIN - ALL TEST CASES
    // =========================================================

    List<TestCaseResponse> getProblemTestCases(
            Long problemId
    );

    // =========================================================
    // PUBLIC - VISIBLE TEST CASES ONLY
    // =========================================================

    List<TestCaseResponse> getVisibleTestCases(
            Long problemId
    );

    // =========================================================
    // ADMIN
    // =========================================================

    TestCaseResponse updateTestCase(
            Long id,
            UpdateTestCaseRequest request
    );

    void deleteTestCase(
            Long id
    );
}