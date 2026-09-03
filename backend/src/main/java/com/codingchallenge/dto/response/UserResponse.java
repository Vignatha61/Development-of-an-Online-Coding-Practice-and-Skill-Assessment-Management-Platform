package com.codingchallenge.dto.response;

import com.codingchallenge.enums.Role;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserResponse {

    private Long id;

    private String fullName;

    private String username;

    private String email;

    private Role role;

    private LocalDateTime createdAt;

    private Integer xp;
}