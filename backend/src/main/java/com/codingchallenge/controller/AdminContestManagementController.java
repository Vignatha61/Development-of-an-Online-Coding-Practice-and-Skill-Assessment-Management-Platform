package com.codingchallenge.controller;

import com.codingchallenge.dto.request.AdminContestManagementRequest;
import com.codingchallenge.dto.response.AdminContestManagementResponse;
import com.codingchallenge.service.AdminContestManagementService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/contest-management")
@RequiredArgsConstructor
public class AdminContestManagementController {

    private final AdminContestManagementService
            adminContestManagementService;


    // =========================================================
    // CREATE
    // =========================================================

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AdminContestManagementResponse>
    createContest(
            @Valid
            @RequestBody
            AdminContestManagementRequest request
    ) {

        AdminContestManagementResponse response =
                adminContestManagementService.createContest(
                        request
                );

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }


    // =========================================================
    // UPDATE
    // =========================================================

    @PutMapping("/{contestId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AdminContestManagementResponse>
    updateContest(
            @PathVariable("contestId")
            Long contestId,

            @Valid
            @RequestBody
            AdminContestManagementRequest request
    ) {

        if (contestId == null || contestId <= 0) {

            throw new IllegalArgumentException(
                    "Contest ID is required."
            );
        }

        AdminContestManagementResponse response =
                adminContestManagementService.updateContest(
                        contestId,
                        request
                );

        return ResponseEntity.ok(response);
    }


    // =========================================================
    // GET ONE
    // =========================================================

    @GetMapping("/{contestId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AdminContestManagementResponse>
    getContest(
            @PathVariable("contestId")
            Long contestId
    ) {

        if (contestId == null || contestId <= 0) {

            throw new IllegalArgumentException(
                    "Contest ID is required."
            );
        }

        return ResponseEntity.ok(
                adminContestManagementService.getContest(
                        contestId
                )
        );
    }


    // =========================================================
    // GET ALL
    // =========================================================

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<AdminContestManagementResponse>>
    getAllContests() {

        return ResponseEntity.ok(
                adminContestManagementService
                        .getAllContests()
        );
    }


    // =========================================================
    // DELETE
    // =========================================================

    @DeleteMapping("/{contestId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void>
    deleteContest(
            @PathVariable("contestId")
            Long contestId
    ) {

        if (contestId == null || contestId <= 0) {

            throw new IllegalArgumentException(
                    "Contest ID is required."
            );
        }

        adminContestManagementService.deleteContest(
                contestId
        );

        return ResponseEntity.noContent().build();
    }
}