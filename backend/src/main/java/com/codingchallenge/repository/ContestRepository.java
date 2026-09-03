package com.codingchallenge.repository;

import com.codingchallenge.entity.Contest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ContestRepository
        extends JpaRepository<Contest, Long> {

    // =========================================================
    // UPCOMING
    // =========================================================

    List<Contest>
    findByStartTimeAfterOrderByStartTimeAsc(
            LocalDateTime now
    );

    // =========================================================
    // LIVE
    // =========================================================

    List<Contest>
    findByStartTimeLessThanEqualAndEndTimeGreaterThanOrderByStartTimeAsc(
            LocalDateTime now,
            LocalDateTime endTime
    );

    // =========================================================
    // COMPLETED
    // =========================================================

    List<Contest>
    findByEndTimeBeforeOrderByEndTimeDesc(
            LocalDateTime now
    );

    // =========================================================
    // ALL
    // =========================================================

    List<Contest>
    findAllByOrderByStartTimeAsc();
}