package com.codingchallenge.controller;

import com.codingchallenge.dto.response.ProblemHelpResponse;
import com.codingchallenge.service.ProblemHelpService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/problems")
@RequiredArgsConstructor
public class ProblemHelpController {

    private final ProblemHelpService problemHelpService;


    // =========================================================
    // GET PROBLEM HELP
    //
    // Returns:
    // - hints
    // - unlocked hints
    // - editorial availability
    // - editorial unlock state
    // - failed attempts
    // - editorial unlock requirement
    // - current XP
    // =========================================================

    @GetMapping("/{problemId}/help")
    public ProblemHelpResponse getHelp(
            @PathVariable Long problemId
    ) {

        return problemHelpService.getHelp(
                problemId
        );
    }
}