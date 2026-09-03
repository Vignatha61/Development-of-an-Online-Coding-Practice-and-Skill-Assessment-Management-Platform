package com.codingchallenge.controller;

import com.codingchallenge.dto.response.UnlockResponse;
import com.codingchallenge.dto.response.XpResponse;
import com.codingchallenge.entity.ProblemUnlock;
import com.codingchallenge.service.XpService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/xp")
@RequiredArgsConstructor
public class XpController {

    private final XpService xpService;

    @GetMapping("/balance")
    public XpResponse getXpBalance() {

        return xpService.getCurrentXp();
    }

    @GetMapping("/problems/{problemId}/unlocks")
    public List<ProblemUnlock> getProblemUnlocks(
            @PathVariable Long problemId
    ) {

        return xpService.getProblemUnlocks(
                problemId
        );
    }

    @PostMapping(
            "/problems/{problemId}/hints/{hintIndex}/unlock"
    )
    public UnlockResponse unlockHint(
            @PathVariable Long problemId,
            @PathVariable Integer hintIndex
    ) {

        return xpService.unlockHint(
                problemId,
                hintIndex
        );
    }

    @PostMapping(
            "/problems/{problemId}/editorial/unlock"
    )
    public UnlockResponse unlockEditorial(
            @PathVariable Long problemId
    ) {

        return xpService.unlockEditorial(
                problemId
        );
    }
}