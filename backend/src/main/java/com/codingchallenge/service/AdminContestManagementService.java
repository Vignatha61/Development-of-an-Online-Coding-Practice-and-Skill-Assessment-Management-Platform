package com.codingchallenge.service;

import com.codingchallenge.dto.request.AdminContestManagementRequest;
import com.codingchallenge.dto.response.AdminContestManagementResponse;

import java.util.List;

public interface AdminContestManagementService {

    // =========================================================
    // CREATE CONTEST
    // =========================================================

    AdminContestManagementResponse createContest(
            AdminContestManagementRequest request
    );


    // =========================================================
    // UPDATE CONTEST
    // =========================================================

    AdminContestManagementResponse updateContest(
            Long contestId,
            AdminContestManagementRequest request
    );


    // =========================================================
    // GET CONTEST
    // =========================================================

    AdminContestManagementResponse getContest(
            Long contestId
    );


    // =========================================================
    // GET ALL CONTESTS
    // =========================================================

    List<AdminContestManagementResponse> getAllContests();


    // =========================================================
    // DELETE CONTEST
    // =========================================================

    void deleteContest(
            Long contestId
    );
}