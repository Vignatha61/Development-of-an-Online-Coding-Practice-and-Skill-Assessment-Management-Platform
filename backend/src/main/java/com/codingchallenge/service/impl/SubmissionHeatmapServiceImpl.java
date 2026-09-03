package com.codingchallenge.service.impl;

import com.codingchallenge.dto.response.SubmissionHeatmapResponse;
import com.codingchallenge.entity.Submission;
import com.codingchallenge.entity.User;
import com.codingchallenge.exception.ResourceNotFoundException;
import com.codingchallenge.repository.SubmissionRepository;
import com.codingchallenge.repository.UserRepository;
import com.codingchallenge.service.SubmissionHeatmapService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SubmissionHeatmapServiceImpl
        implements SubmissionHeatmapService {

    private final SubmissionRepository submissionRepository;

    private final UserRepository userRepository;


    // =========================================================
    // HEATMAP
    // =========================================================

    @Override
    public SubmissionHeatmapResponse getCurrentUserHeatmap() {

        User user =
                getCurrentUser();

        // -----------------------------------------------------
        // Get all submissions
        // -----------------------------------------------------

        List<Submission> submissions =
                submissionRepository.findByUserId(
                        user.getId()
                );

        if (submissions == null) {
            submissions = new ArrayList<>();
        }


        // -----------------------------------------------------
        // Group submissions by date
        // -----------------------------------------------------

        Map<LocalDate, Integer> activityMap =
                new LinkedHashMap<>();


        for (Submission submission : submissions) {

            if (submission == null
                    || submission.getSubmittedAt() == null) {

                continue;
            }

            LocalDate date =
                    submission
                            .getSubmittedAt()
                            .toLocalDate();

            activityMap.merge(
                    date,
                    1,
                    Integer::sum
            );
        }


        // -----------------------------------------------------
        // Total submissions
        // -----------------------------------------------------

        int totalSubmissions =
                submissions.size();


        // -----------------------------------------------------
        // Active days
        // -----------------------------------------------------

        int activeDays =
                activityMap.size();


        // -----------------------------------------------------
        // Build activity list
        // -----------------------------------------------------

        List<SubmissionHeatmapResponse.DailyActivity>
                activity =
                activityMap.entrySet()
                        .stream()
                        .sorted(
                                Map.Entry.comparingByKey()
                        )
                        .map(entry ->
                                SubmissionHeatmapResponse
                                        .DailyActivity
                                        .builder()
                                        .date(
                                                entry.getKey()
                                                        .toString()
                                        )
                                        .submissionCount(
                                                entry.getValue()
                                        )
                                        .build()
                        )
                        .toList();


        // -----------------------------------------------------
        // Current streak
        // -----------------------------------------------------

        int currentStreak =
                calculateCurrentStreak(
                        activityMap
                );


        // -----------------------------------------------------
        // Longest streak
        // -----------------------------------------------------

        int longestStreak =
                calculateLongestStreak(
                        activityMap
                );


        // -----------------------------------------------------
        // Response
        // -----------------------------------------------------

        return SubmissionHeatmapResponse
                .builder()

                .totalSubmissions(
                        totalSubmissions
                )

                .activeDays(
                        activeDays
                )

                .currentStreak(
                        currentStreak
                )

                .longestStreak(
                        longestStreak
                )

                .activity(
                        activity
                )

                .build();
    }


    // =========================================================
    // CURRENT STREAK
    // =========================================================

    private int calculateCurrentStreak(
            Map<LocalDate, Integer> activityMap
    ) {

        if (activityMap.isEmpty()) {
            return 0;
        }


        LocalDate today =
                LocalDate.now();


        // -----------------------------------------------------
        // If user has not submitted today, the streak can still
        // continue from yesterday.
        // -----------------------------------------------------

        LocalDate currentDate;


        if (activityMap.containsKey(today)) {

            currentDate = today;

        } else {

            currentDate =
                    today.minusDays(1);

            if (!activityMap.containsKey(currentDate)) {
                return 0;
            }
        }


        int streak = 0;


        while (activityMap.containsKey(currentDate)) {

            streak++;

            currentDate =
                    currentDate.minusDays(1);
        }


        return streak;
    }


    // =========================================================
    // LONGEST STREAK
    // =========================================================

    private int calculateLongestStreak(
            Map<LocalDate, Integer> activityMap
    ) {

        if (activityMap.isEmpty()) {
            return 0;
        }


        List<LocalDate> dates =
                activityMap.keySet()
                        .stream()
                        .sorted()
                        .toList();


        int longest = 1;

        int current = 1;


        for (int i = 1;
             i < dates.size();
             i++) {

            LocalDate previous =
                    dates.get(i - 1);

            LocalDate currentDate =
                    dates.get(i);


            if (previous.plusDays(1)
                    .equals(currentDate)) {

                current++;

                longest =
                        Math.max(
                                longest,
                                current
                        );

            } else {

                current = 1;
            }
        }


        return longest;
    }


    // =========================================================
    // CURRENT USER
    // =========================================================

    private User getCurrentUser() {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();


        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getName() == null
                || authentication.getName().isBlank()) {

            throw new SecurityException(
                    "User is not authenticated."
            );
        }


        String identity =
                authentication.getName();


        return userRepository
                .findByUsername(identity)

                .orElseGet(() ->
                        userRepository
                                .findByEmail(identity)

                                .orElseThrow(() ->
                                        new ResourceNotFoundException(
                                                "Current user not found."
                                        )
                                )
                );
    }
}