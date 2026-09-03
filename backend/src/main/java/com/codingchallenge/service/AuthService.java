package com.codingchallenge.service;

import com.codingchallenge.dto.request.LoginRequest;
import com.codingchallenge.dto.request.RegisterRequest;
import com.codingchallenge.dto.request.VerifyOtpRequest;
import com.codingchallenge.dto.response.AuthResponse;

public interface AuthService {

    AuthResponse register(RegisterRequest request);

    AuthResponse verifyOtp(VerifyOtpRequest request);

    AuthResponse login(LoginRequest request);

    void changePassword(
            String email,
            String currentPassword,
            String newPassword,
            String confirmPassword
    );
}