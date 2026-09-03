package com.codingchallenge.service.impl;

import com.codingchallenge.entity.PasswordResetOtp;
import com.codingchallenge.entity.User;
import com.codingchallenge.repository.PasswordResetOtpRepository;
import com.codingchallenge.repository.UserRepository;
import com.codingchallenge.service.EmailService;
import com.codingchallenge.service.PasswordResetService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Random;

@Service
@RequiredArgsConstructor
public class PasswordResetServiceImpl implements PasswordResetService {

    private final PasswordResetOtpRepository passwordResetOtpRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    @Override
    @Transactional
    public void sendResetOtp(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("No account found with this email")
                );

        String otp = String.format(
                "%06d",
                new Random().nextInt(1_000_000)
        );

        String otpHash = passwordEncoder.encode(otp);

        passwordResetOtpRepository.deleteByEmail(email);

        PasswordResetOtp resetOtp = PasswordResetOtp.builder()
                .email(email)
                .otp(otpHash)
                .expiresAt(LocalDateTime.now().plusMinutes(10))
                .verified(false)
                .createdAt(LocalDateTime.now())
                .build();

        passwordResetOtpRepository.save(resetOtp);

        String message =
                "Hello " + user.getFullName() + ",\n\n" +
                        "Your CodeVignexa password reset OTP is: "
                        + otp + "\n\n" +
                        "This OTP is valid for 10 minutes.\n\n" +
                        "If you did not request a password reset, please ignore this email.";

        emailService.sendEmail(
                email,
                "CodeVignexa - Password Reset OTP",
                message
        );
    }

    @Override
    @Transactional
    public boolean verifyResetOtp(String email, String otp) {

        PasswordResetOtp resetOtp =
                passwordResetOtpRepository.findByEmail(email)
                        .orElse(null);

        if (resetOtp == null) {
            return false;
        }

        if (resetOtp.getExpiresAt()
                .isBefore(LocalDateTime.now())) {

            passwordResetOtpRepository.deleteByEmail(email);
            return false;
        }

        if (resetOtp.isVerified()) {
            return true;
        }

        boolean valid = passwordEncoder.matches(
                otp,
                resetOtp.getOtp()
        );

        if (valid) {
            resetOtp.setVerified(true);
            passwordResetOtpRepository.save(resetOtp);
        }

        return valid;
    }

    @Override
    @Transactional
    public void resetPassword(
            String email,
            String newPassword
    ) {

        PasswordResetOtp resetOtp =
                passwordResetOtpRepository.findByEmail(email)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Please request a password reset OTP first"
                                )
                        );

        if (resetOtp.getExpiresAt()
                .isBefore(LocalDateTime.now())) {

            passwordResetOtpRepository.deleteByEmail(email);

            throw new RuntimeException("OTP has expired");
        }

        if (!resetOtp.isVerified()) {
            throw new RuntimeException(
                    "Please verify the OTP before resetting your password"
            );
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("User not found")
                );

        user.setPassword(
                passwordEncoder.encode(newPassword)
        );

        userRepository.save(user);

        passwordResetOtpRepository.deleteByEmail(email);
    }
}