package com.codingchallenge.controller;

import com.codingchallenge.dto.request.RunSampleRequest;
import com.codingchallenge.dto.request.SubmissionRequest;
import com.codingchallenge.dto.response.RunSampleResponse;
import com.codingchallenge.dto.response.SubmissionResponse;
import com.codingchallenge.service.SubmissionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/submissions")
@RequiredArgsConstructor
public class SubmissionController {

    private final SubmissionService submissionService;

    // =========================================================
    // CREATE / SUBMIT SOLUTION
    // =========================================================

    @PostMapping
    public SubmissionResponse createSubmission(
            @Valid @RequestBody SubmissionRequest request
    ) {

        return submissionService.createSubmission(request);
    }

    // =========================================================
    // RUN SAMPLE TEST CASES
    // =========================================================

    @PostMapping("/run-samples")
    public RunSampleResponse runSampleTests(
            @Valid @RequestBody RunSampleRequest request
    ) {

        return submissionService.runSampleTests(
                request.getProblemId(),
                request.getSourceCode(),
                request.getLanguage()
        );
    }

    // =========================================================
    // GET ONE SUBMISSION
    //
    // SECURITY IS ENFORCED INSIDE SubmissionServiceImpl:
    //
    // ADMIN  -> can view any submission
    // USER   -> can view only his/her own submission
    // =========================================================

    @GetMapping("/{id}")
    public SubmissionResponse getSubmissionById(
            @PathVariable Long id
    ) {

        return submissionService.getSubmissionById(id);
    }

    // =========================================================
    // GET ALL SUBMISSIONS
    //
    // ADMIN ONLY
    // =========================================================

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<SubmissionResponse> getAllSubmissions() {

        return submissionService.getAllSubmissions();
    }

    // =========================================================
    // GET SUBMISSIONS BY USER
    //
    // USER:
    //   Can retrieve only their own submissions.
    //
    // ADMIN:
    //   Can retrieve any user's submissions.
    // =========================================================

    @GetMapping("/user/{userId}")
    public List<SubmissionResponse> getByUser(
            @PathVariable Long userId
    ) {

        return submissionService.getSubmissionsByUser(userId);
    }

    // =========================================================
    // GET SUBMISSIONS BY PROBLEM
    //
    // USER:
    //   Gets only their own submissions for the problem.
    //
    // ADMIN:
    //   Gets all submissions for the problem.
    // =========================================================

    @GetMapping("/problem/{problemId}")
    public List<SubmissionResponse> getByProblem(
            @PathVariable Long problemId
    ) {

        return submissionService.getSubmissionsByProblem(problemId);
    }
}