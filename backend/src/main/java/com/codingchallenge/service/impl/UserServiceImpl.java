package com.codingchallenge.service.impl;

import com.codingchallenge.dto.response.UserResponse;
import com.codingchallenge.entity.User;
import com.codingchallenge.exception.ResourceNotFoundException;
import com.codingchallenge.repository.UserRepository;
import com.codingchallenge.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;

    @Override
    public UserResponse getCurrentUser() {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        if (authentication == null ||
                !authentication.isAuthenticated()) {

            throw new ResourceNotFoundException(
                    "User not authenticated"
            );
        }

        String email =
                authentication.getName();

        User user =
                userRepository.findByEmail(email)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "User not found"
                                )
                        );

        return UserResponse.builder()

                .id(user.getId())

                .fullName(user.getFullName())

                .username(user.getUsername())

                .email(user.getEmail())

                .role(user.getRole())

                .createdAt(user.getCreatedAt())

                /*
                 * IMPORTANT:
                 * Return XP to frontend.
                 */
                .xp(
                        user.getXp() == null
                                ? 0
                                : user.getXp()
                )

                .build();
    }
}