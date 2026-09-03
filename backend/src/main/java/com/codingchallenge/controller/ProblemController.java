package com.codingchallenge.controller;

import com.codingchallenge.dto.request.ProblemRequest;
import com.codingchallenge.dto.response.ProblemPageResponse;
import com.codingchallenge.dto.response.ProblemResponse;
import com.codingchallenge.service.ProblemService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/problems")
@RequiredArgsConstructor
public class ProblemController {

    private final ProblemService problemService;


    // =========================================================
    // CREATE
    // =========================================================

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public ProblemResponse createProblem(
            @Valid @RequestBody ProblemRequest request
    ) {

        return problemService.createProblem(request);
    }


    // =========================================================
    // GET ALL
    // =========================================================

    @GetMapping
    public List<ProblemResponse> getAllProblems() {

        return problemService.getAllProblems();
    }


    // =========================================================
    // PAGINATED PROBLEM BROWSER
    // =========================================================

    @GetMapping("/browse")
    public ProblemPageResponse browseProblems(

            @RequestParam(
                    required = false,
                    defaultValue = "ALL"
            )
            String status,

            @RequestParam(
                    required = false
            )
            String difficulty,

            @RequestParam(
                    required = false
            )
            String topic,

            @RequestParam(
                    required = false
            )
            String keyword,

            @RequestParam(
                    defaultValue = "0"
            )
            int page,

            @RequestParam(
                    defaultValue = "10"
            )
            int size,

            @RequestParam(
                    defaultValue = "newest"
            )
            String sortBy,

            @RequestParam(
                    defaultValue = "desc"
            )
            String sortDirection
    ) {

        return problemService.browseProblems(
                status,
                difficulty,
                topic,
                keyword,
                page,
                size,
                sortBy,
                sortDirection
        );
    }


    // =========================================================
    // GET BY ID
    // =========================================================

    @GetMapping("/{id}")
    public ProblemResponse getProblemById(
            @PathVariable Long id
    ) {

        return problemService.getProblemById(id);
    }


    // =========================================================
    // UPDATE
    // =========================================================

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ProblemResponse updateProblem(
            @PathVariable Long id,
            @Valid @RequestBody ProblemRequest request
    ) {

        return problemService.updateProblem(
                id,
                request
        );
    }


    // =========================================================
    // DELETE
    // =========================================================

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void deleteProblem(
            @PathVariable Long id
    ) {

        problemService.deleteProblem(id);
    }


    // =========================================================
    // SEARCH
    // =========================================================

    @GetMapping("/search")
    public List<ProblemResponse> searchProblems(
            @RequestParam String keyword
    ) {

        return problemService.search(keyword);
    }


    // =========================================================
    // DIFFICULTY
    // =========================================================

    @GetMapping("/difficulty/{difficulty}")
    public List<ProblemResponse> filterByDifficulty(
            @PathVariable String difficulty
    ) {

        return problemService.filterByDifficulty(
                difficulty
        );
    }


    // =========================================================
    // TOPIC
    // =========================================================

    @GetMapping("/topic/{topic}")
    public List<ProblemResponse> filterByTopic(
            @PathVariable String topic
    ) {

        return problemService.filterByTopic(topic);
    }
}