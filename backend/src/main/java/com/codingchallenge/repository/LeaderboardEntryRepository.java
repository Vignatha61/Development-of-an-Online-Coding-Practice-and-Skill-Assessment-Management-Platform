package com.codingchallenge.repository;

import com.codingchallenge.entity.LeaderboardEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LeaderboardEntryRepository
        extends JpaRepository<LeaderboardEntry, Long> {

    // =========================================================
    // FIND ONE ENTRY
    // =========================================================

    Optional<LeaderboardEntry>
    findByUserIdAndPeriodTypeAndLanguage(
            Long userId,
            String periodType,
            String language
    );


    // =========================================================
    // FIND BY PERIOD
    // =========================================================

    List<LeaderboardEntry>
    findByPeriodType(
            String periodType
    );


    // =========================================================
    // FIND BY PERIOD + LANGUAGE
    // =========================================================

    List<LeaderboardEntry>
    findByPeriodTypeAndLanguage(
            String periodType,
            String language
    );


    // =========================================================
    // FIND BY PERIOD + LANGUAGE IGNORE CASE
    // =========================================================

    List<LeaderboardEntry>
    findByPeriodTypeAndLanguageIgnoreCase(
            String periodType,
            String language
    );


    // =========================================================
    // USER ENTRIES
    // =========================================================

    List<LeaderboardEntry>
    findByUserId(
            Long userId
    );


    // =========================================================
    // LANGUAGE
    // =========================================================

    List<LeaderboardEntry>
    findByLanguageIgnoreCase(
            String language
    );


    // =========================================================
    // SORTED
    // =========================================================

    List<LeaderboardEntry>
    findByPeriodTypeOrderByWeightedScoreDesc(
            String periodType
    );


    List<LeaderboardEntry>
    findByPeriodTypeAndLanguageOrderByWeightedScoreDesc(
            String periodType,
            String language
    );


    // =========================================================
    // DELETE USER ENTRIES
    // =========================================================

    void deleteByUserId(
            Long userId
    );
}