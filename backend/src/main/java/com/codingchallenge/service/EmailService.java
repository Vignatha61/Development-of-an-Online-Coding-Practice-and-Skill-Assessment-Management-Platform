
package com.codingchallenge.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class EmailService {

    private static final String RESEND_API_URL =
            "https://api.resend.com/emails";

    private static final HttpClient HTTP_CLIENT =
            HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(15))
                    .build();

    private final ObjectMapper objectMapper;

    @Value("${RESEND_API_KEY}")
    private String resendApiKey;

    @Value("${RESEND_FROM_EMAIL}")
    private String fromEmail;

    // =========================================================
    // SEND EMAIL USING RESEND HTTPS API
    // =========================================================

    public void sendEmail(
            String to,
            String subject,
            String text
    ) {

        try {

            Map<String, Object> emailPayload = Map.of(
                    "from", fromEmail,
                    "to", List.of(to),
                    "subject", subject,
                    "text", text
            );

            String requestBody =
                    objectMapper.writeValueAsString(emailPayload);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(RESEND_API_URL))
                    .timeout(Duration.ofSeconds(30))
                    .header(
                            "Authorization",
                            "Bearer " + resendApiKey
                    )
                    .header(
                            "Content-Type",
                            "application/json"
                    )
                    .header(
                            "Accept",
                            "application/json"
                    )
                    .header(
                            "User-Agent",
                            "CodeVignexa/1.0"
                    )
                    .POST(
                            HttpRequest.BodyPublishers.ofString(
                                    requestBody
                            )
                    )
                    .build();

            HttpResponse<String> response =
                    HTTP_CLIENT.send(
                            request,
                            HttpResponse.BodyHandlers.ofString()
                    );

            if (response.statusCode() < 200 ||
                    response.statusCode() >= 300) {

                throw new IllegalStateException(
                        "Resend email API failed. HTTP status: "
                                + response.statusCode()
                                + ". Response: "
                                + response.body()
                );
            }

        } catch (InterruptedException e) {

            Thread.currentThread().interrupt();

            throw new IllegalStateException(
                    "Email sending was interrupted.",
                    e
            );

        } catch (IOException e) {

            throw new IllegalStateException(
                    "Unable to communicate with Resend email API.",
                    e
            );
        }
    }

    // =========================================================
    // SEND REGISTRATION OTP EMAIL
    // =========================================================

    public void sendOtpEmail(
            String to,
            String fullName,
            String otp
    ) {

        String subject =
                "CodeVignexa - Email Verification OTP";

        String text =
                "Hello " + fullName + ",\n\n" +
                "Welcome to CodeVignexa and Performance Evaluation System.\n\n" +
                "Your email verification OTP is:\n\n" +
                otp + "\n\n" +
                "This OTP is valid for 10 minutes.\n\n" +
                "Please do not share this OTP with anyone.\n\n" +
                "If you did not request this registration, please ignore this email.\n\n" +
                "Regards,\n" +
                "CodeVignexa Team";

        sendEmail(to, subject, text);
    }
}
