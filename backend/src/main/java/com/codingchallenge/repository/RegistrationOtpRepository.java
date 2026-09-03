package com.codingchallenge.repository;

import com.codingchallenge.entity.RegistrationOtp;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

public interface RegistrationOtpRepository
        extends JpaRepository<RegistrationOtp, Long> {

    Optional<RegistrationOtp> findByEmail(String email);

    @Modifying
    @Transactional
    @Query("DELETE FROM RegistrationOtp r WHERE r.email = :email")
    void deleteByEmail(@Param("email") String email);
}