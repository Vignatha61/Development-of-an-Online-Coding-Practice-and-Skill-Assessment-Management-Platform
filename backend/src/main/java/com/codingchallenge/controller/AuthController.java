package com.codingchallenge.controller;

import com.codingchallenge.dto.request.ChangePasswordRequest;
import com.codingchallenge.dto.request.ForgotPasswordRequest;
import com.codingchallenge.dto.request.LoginRequest;
import com.codingchallenge.dto.request.RegisterRequest;
import com.codingchallenge.dto.request.ResetPasswordRequest;
import com.codingchallenge.dto.request.VerifyOtpRequest;
import com.codingchallenge.dto.request.VerifyResetOtpRequest;
import com.codingchallenge.dto.response.AuthResponse;
import com.codingchallenge.service.AuthService;
import com.codingchallenge.service.PasswordResetService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    private final PasswordResetService passwordResetService;

    // ============================================================
    // REGISTER
    // ============================================================

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @Valid @RequestBody RegisterRequest request
    ) {

        return ResponseEntity.ok(
                authService.register(request)
        );
    }

    // ============================================================
    // VERIFY REGISTRATION OTP
    // ============================================================

    @PostMapping("/verify-otp")
    public ResponseEntity<AuthResponse> verifyOtp(
            @Valid @RequestBody VerifyOtpRequest request
    ) {

        return ResponseEntity.ok(
                authService.verifyOtp(request)
        );
    }

    // ============================================================
    // LOGIN
    // ============================================================

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request
    ) {

        return ResponseEntity.ok(
                authService.login(request)
        );
    }

    // ============================================================
    // FORGOT PASSWORD
    // ============================================================

    @PostMapping("/forgot-password")
    public ResponseEntity<String> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request
    ) {

        passwordResetService.sendResetOtp(
                request.getEmail()
        );

        return ResponseEntity.ok(
                "Password reset OTP sent to your email."
        );
    }

    // ============================================================
    // VERIFY PASSWORD RESET OTP
    // ============================================================

    @PostMapping("/verify-reset-otp")
    public ResponseEntity<String> verifyResetOtp(
            @Valid @RequestBody VerifyResetOtpRequest request
    ) {

        boolean verified =
                passwordResetService.verifyResetOtp(
                        request.getEmail(),
                        request.getOtp()
                );

        if (!verified) {

            return ResponseEntity.badRequest()
                    .body(
                            "Invalid or expired OTP"
                    );
        }

        return ResponseEntity.ok(
                "OTP verified successfully. You can now reset your password."
        );
    }

    // ============================================================
    // RESET PASSWORD
    // ============================================================

    @PostMapping("/reset-password")
    public ResponseEntity<String> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request
    ) {

        passwordResetService.resetPassword(
                request.getEmail(),
                request.getNewPassword()
        );

        return ResponseEntity.ok(
                "Password reset successfully. You can now login with your new password."
        );
    }

    // ============================================================
    // CHANGE PASSWORD
    // ============================================================

    @PostMapping("/change-password")
    public ResponseEntity<String> changePassword(
            Authentication authentication,
            @Valid @RequestBody ChangePasswordRequest request
    ) {

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getName() == null
                || authentication.getName().isBlank()) {

            return ResponseEntity.status(401)
                    .body("User is not authenticated.");
        }

        // The email comes directly from the authenticated JWT.
        String email =
                authentication.getName();

        authService.changePassword(
                email,
                request.getCurrentPassword(),
                request.getNewPassword(),
                request.getConfirmPassword()
        );

        return ResponseEntity.ok(
                "Password changed successfully."
        );
    }
}