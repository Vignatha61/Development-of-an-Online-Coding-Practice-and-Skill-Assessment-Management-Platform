package com.codingchallenge.dto.response;

import lombok.*;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EditorialResponse {

    private String hints;

    private boolean editorialUnlocked;

    private String editorial;

    private int failedAttempts;

    private int unlockAfterAttempts;
}