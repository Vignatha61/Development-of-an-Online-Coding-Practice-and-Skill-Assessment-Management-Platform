package com.codingchallenge.service;

public interface RegistrationOtpService {

    void generateAndSendOtp(
            String email,
            String fullName,
            String username,
            String password
    );

    boolean verifyRegistrationOtp(
            String email,
            String otp
    );
}