package com.codingchallenge.controller;

import com.codingchallenge.service.EmailService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/test-email")
@RequiredArgsConstructor
public class EmailTestController {

    private final EmailService emailService;

    @GetMapping
    public String testEmail() {

        emailService.sendEmail(
                "chelimalavignatha@gmail.com",
                "CodeVignexa Email Test",
                "Email service is working successfully!"
        );

        return "Test email sent successfully";
    }
}