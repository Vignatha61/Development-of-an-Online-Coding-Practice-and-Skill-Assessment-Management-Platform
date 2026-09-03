package com.codingchallenge.service;

import com.codingchallenge.dto.request.AdminUserUpdateRequest;
import com.codingchallenge.dto.response.AdminUserResponse;

import java.util.List;

public interface AdminUserService {

    List<AdminUserResponse> getAllUsers(
            String keyword,
            String role,
            Boolean enabled
    );

    AdminUserResponse getUserById(
            Long userId
    );

    AdminUserResponse updateUserRole(
            Long userId,
            AdminUserUpdateRequest request
    );

    AdminUserResponse updateUserStatus(
            Long userId,
            boolean enabled
    );

    void deleteUser(
            Long userId
    );
}