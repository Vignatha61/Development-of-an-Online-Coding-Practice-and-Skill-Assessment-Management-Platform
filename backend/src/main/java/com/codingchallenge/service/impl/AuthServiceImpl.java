package com.codingchallenge.service.impl;

import com.codingchallenge.dto.request.LoginRequest;
import com.codingchallenge.dto.request.RegisterRequest;
import com.codingchallenge.dto.request.VerifyOtpRequest;
import com.codingchallenge.dto.response.AuthResponse;
import com.codingchallenge.entity.RegistrationOtp;
import com.codingchallenge.entity.User;
import com.codingchallenge.enums.Role;
import com.codingchallenge.repository.RegistrationOtpRepository;
import com.codingchallenge.repository.UserRepository;
import com.codingchallenge.security.service.JwtService;
import com.codingchallenge.service.AuthService;
import com.codingchallenge.service.RegistrationOtpService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final RegistrationOtpRepository registrationOtpRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final RegistrationOtpService registrationOtpService;

    // ============================================================
    // REGISTER
    // ============================================================

    @Override
    public AuthResponse register(RegisterRequest request) {

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already exists");
        }

        if (userRepository.existsByUsername(request.getUsername())) {
            throw new RuntimeException("Username already exists");
        }

        registrationOtpService.generateAndSendOtp(
                request.getEmail(),
                request.getFullName(),
                request.getUsername(),
                request.getPassword()
        );

        return AuthResponse.builder()
                .token(null)
                .message(
                        "OTP sent to your email. Please verify your email to complete registration."
                )
                .build();
    }

    // ============================================================
    // VERIFY REGISTRATION OTP
    // ============================================================

    @Override
    @Transactional
    public AuthResponse verifyOtp(VerifyOtpRequest request) {

        RegistrationOtp registrationOtp =
                registrationOtpRepository.findByEmail(request.getEmail())
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "No pending registration found for this email"
                                )
                        );

        // --------------------------------------------------------
        // CHECK OTP ALREADY VERIFIED
        // --------------------------------------------------------

        if (registrationOtp.isVerified()) {
            throw new RuntimeException("OTP already verified");
        }

        // --------------------------------------------------------
        // CHECK OTP EXPIRY
        // --------------------------------------------------------

        if (registrationOtp.getExpiresAt() == null ||
                registrationOtp.getExpiresAt().isBefore(LocalDateTime.now())) {

            registrationOtpRepository.deleteByEmail(request.getEmail());

            throw new RuntimeException(
                    "OTP has expired. Please register again."
            );
        }

        // --------------------------------------------------------
        // CHECK OTP VALUE
        // --------------------------------------------------------

        String enteredOtp = request.getOtp();

        if (enteredOtp == null ||
                enteredOtp.trim().isEmpty()) {

            throw new RuntimeException(
                    "OTP is required"
            );
        }

        enteredOtp = enteredOtp.trim();

        if (!enteredOtp.matches("\\d{6}")) {

            throw new RuntimeException(
                    "OTP must be exactly 6 digits"
            );
        }

        // --------------------------------------------------------
        // COMPARE ENTERED OTP WITH HASHED OTP
        // --------------------------------------------------------

        if (registrationOtp.getOtp() == null ||
                !passwordEncoder.matches(
                        enteredOtp,
                        registrationOtp.getOtp()
                )) {

            throw new RuntimeException(
                    "Invalid OTP"
            );
        }

        // --------------------------------------------------------
        // CHECK EMAIL AGAIN
        // --------------------------------------------------------

        if (userRepository.existsByEmail(
                registrationOtp.getEmail()
        )) {

            registrationOtpRepository.deleteByEmail(
                    request.getEmail()
            );

            throw new RuntimeException(
                    "Email already exists"
            );
        }

        // --------------------------------------------------------
        // CHECK USERNAME AGAIN
        // --------------------------------------------------------

        if (userRepository.existsByUsername(
                registrationOtp.getUsername()
        )) {

            registrationOtpRepository.deleteByEmail(
                    request.getEmail()
            );

            throw new RuntimeException(
                    "Username already exists"
            );
        }

        // --------------------------------------------------------
        // CREATE USER
        // --------------------------------------------------------

        User user = User.builder()
                .fullName(registrationOtp.getFullName())
                .username(registrationOtp.getUsername())
                .email(registrationOtp.getEmail())

                /*
                 * RegistrationOtpService should already store
                 * the encoded password.
                 */
                .password(registrationOtp.getPassword())

                .role(Role.USER)

                .createdAt(LocalDateTime.now())

                /*
                 * NEW USER STARTING XP
                 */
                .xp(200)

                .build();

        user = userRepository.save(user);

        // --------------------------------------------------------
        // MARK OTP VERIFIED
        // --------------------------------------------------------

        registrationOtp.setVerified(true);

        registrationOtpRepository.save(registrationOtp);

        // --------------------------------------------------------
        // DELETE OTP AFTER SUCCESSFUL REGISTRATION
        // --------------------------------------------------------

        registrationOtpRepository.deleteByEmail(
                request.getEmail()
        );

        // --------------------------------------------------------
        // GENERATE JWT
        // --------------------------------------------------------

        String token = jwtService.generateToken(user);

        // --------------------------------------------------------
        // RESPONSE
        // --------------------------------------------------------

        return AuthResponse.builder()
                .token(token)
                .message(
                        "Email verified and registration successful. You received 200 XP."
                )
                .build();
    }

    // ============================================================
    // LOGIN
    // ============================================================

    @Override
    public AuthResponse login(LoginRequest request) {

        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail(),
                        request.getPassword()
                )
        );

        User user =
                userRepository.findByEmail(request.getEmail())
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "User not found"
                                )
                        );

        String token =
                jwtService.generateToken(user);

        return AuthResponse.builder()
                .token(token)
                .message("Login successful")
                .build();
    }

    // ============================================================
    // CHANGE PASSWORD
    // ============================================================

    @Override
    public void changePassword(
            String email,
            String currentPassword,
            String newPassword,
            String confirmPassword
    ) {

        User user =
                userRepository.findByEmail(email)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "User not found"
                                )
                        );

        // --------------------------------------------------------
        // VERIFY CURRENT PASSWORD
        // --------------------------------------------------------

        if (!passwordEncoder.matches(
                currentPassword,
                user.getPassword()
        )) {

            throw new RuntimeException(
                    "Current password is incorrect"
            );
        }

        // --------------------------------------------------------
        // CHECK CONFIRM PASSWORD
        // --------------------------------------------------------

        if (!newPassword.equals(confirmPassword)) {

            throw new RuntimeException(
                    "New password and confirm password do not match"
            );
        }

        // --------------------------------------------------------
        // PREVENT SAME PASSWORD
        // --------------------------------------------------------

        if (passwordEncoder.matches(
                newPassword,
                user.getPassword()
        )) {

            throw new RuntimeException(
                    "New password must be different from current password"
            );
        }

        // --------------------------------------------------------
        // UPDATE PASSWORD
        // --------------------------------------------------------

        user.setPassword(
                passwordEncoder.encode(newPassword)
        );

        userRepository.save(user);
    }
}