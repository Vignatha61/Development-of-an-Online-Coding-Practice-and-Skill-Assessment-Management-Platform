package com.codingchallenge.service;

public interface PasswordResetService {

    void sendResetOtp(String email);

    boolean verifyResetOtp(String email, String otp);

    void resetPassword(String email, String newPassword);
}