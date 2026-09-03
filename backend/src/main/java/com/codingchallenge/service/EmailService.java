package com.codingchallenge.service;

import lombok.RequiredArgsConstructor;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;

    public void sendEmail(
            String to,
            String subject,
            String text
    ) {

        SimpleMailMessage message = new SimpleMailMessage();

        message.setTo(to);
        message.setSubject(subject);
        message.setText(text);

        mailSender.send(message);
    }

    public void sendOtpEmail(
            String to,
            String fullName,
            String otp
    ) {

        String subject = "CodeVignexa - Email Verification OTP";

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