package com.codingchallenge.service.impl;

import com.codingchallenge.entity.RegistrationOtp;
import com.codingchallenge.repository.RegistrationOtpRepository;
import com.codingchallenge.service.EmailService;
import com.codingchallenge.service.RegistrationOtpService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Random;

@Service
@RequiredArgsConstructor
public class RegistrationOtpServiceImpl implements RegistrationOtpService {

    private final RegistrationOtpRepository registrationOtpRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    /**
     * Generates a 6-digit OTP, stores it securely,
     * and sends it to the user's email.
     */
    @Transactional
    @Override
    public void generateAndSendOtp(
            String email,
            String fullName,
            String username,
            String password
    ) {

        // Generate a random 6-digit OTP
        String otp = String.format(
                "%06d",
                new Random().nextInt(1_000_000)
        );

        // Hash OTP before storing it in database
        String otpHash = passwordEncoder.encode(otp);

        // Hash user's password before temporarily storing it
        String passwordHash = passwordEncoder.encode(password);

        // Remove any previous OTP request for this email
        registrationOtpRepository.deleteByEmail(email);

        // Create new OTP record
        RegistrationOtp registrationOtp = RegistrationOtp.builder()
                .fullName(fullName)
                .username(username)
                .email(email)
                .password(passwordHash)
                .otp(otpHash)
                .expiresAt(LocalDateTime.now().plusMinutes(10))
                .verified(false)
                .createdAt(LocalDateTime.now())
                .build();

        // Save OTP record
        registrationOtpRepository.save(registrationOtp);

        // Email content
        String message =
                "Hello " + fullName + ",\n\n" +
                        "Your CodeVignexa registration OTP is: " + otp + "\n\n" +
                        "This OTP is valid for 10 minutes.\n\n" +
                        "If you did not request this registration, please ignore this email.";

        // Send OTP email
        emailService.sendEmail(
                email,
                "CodeVignexa - Registration OTP",
                message
        );
    }

    /**
     * Verifies the OTP entered by the user.
     */
    @Transactional
    @Override
    public boolean verifyRegistrationOtp(
            String email,
            String otp
    ) {

        // Find OTP record by email
        RegistrationOtp registrationOtp =
                registrationOtpRepository.findByEmail(email)
                        .orElse(null);

        // No OTP found
        if (registrationOtp == null) {
            return false;
        }

        // OTP expired
        if (registrationOtp.getExpiresAt()
                .isBefore(LocalDateTime.now())) {

            registrationOtpRepository.deleteByEmail(email);
            return false;
        }

        // Compare entered OTP with hashed OTP
        boolean matches = passwordEncoder.matches(
                otp,
                registrationOtp.getOtp()
        );

        if (matches) {
            registrationOtp.setVerified(true);
            registrationOtpRepository.save(registrationOtp);
        }

        return matches;
    }
}