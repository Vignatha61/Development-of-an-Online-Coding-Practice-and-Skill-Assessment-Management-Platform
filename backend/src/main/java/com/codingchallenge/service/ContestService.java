package com.codingchallenge.service;

import com.codingchallenge.dto.request.ContestRequest;
import com.codingchallenge.dto.response.ContestResponse;

import java.util.List;

public interface ContestService {

    // =========================================================
    // ADMIN - CONTEST MANAGEMENT
    // =========================================================

    ContestResponse createContest(
            ContestRequest request
    );


    ContestResponse updateContest(
            Long contestId,
            ContestRequest request
    );


    void deleteContest(
            Long contestId
    );


    // =========================================================
    // CONTEST DETAILS
    // =========================================================

    ContestResponse getContestById(
            Long contestId
    );


    List<ContestResponse> getAllContests();


    List<ContestResponse> getUpcomingContests();


    List<ContestResponse> getLiveContests();


    List<ContestResponse> getCompletedContests();


    // =========================================================
    // REGISTRATION
    //
    // Registration is allowed only before the contest starts.
    // =========================================================

    ContestResponse registerForContest(
            Long contestId
    );


    // =========================================================
    // START CONTEST
    //
    // The database does not contain a started_at column.
    //
    // Therefore this method validates:
    //
    // 1. Contest exists.
    // 2. Contest is LIVE.
    // 3. Current user is registered.
    //
    // The returned response exposes the contest problems.
    // =========================================================

    ContestResponse startContest(
            Long contestId
    );


    // =========================================================
    // CONTEST LEADERBOARD
    //
    // Available after the contest ends.
    // =========================================================

    List<ContestResponse> getContestLeaderboard(
            Long contestId
    );


    // =========================================================
    // MY CONTEST RESULT
    // =========================================================

    ContestResponse getMyContestResult(
            Long contestId
    );


    // =========================================================
    // CONTEST PROBLEM ACCESS
    // =========================================================

    ContestResponse getContestProblemAccess(
            Long contestId,
            Long problemId
    );
}