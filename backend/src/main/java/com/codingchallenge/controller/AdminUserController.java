package com.codingchallenge.controller;

import com.codingchallenge.dto.request.AdminUserUpdateRequest;
import com.codingchallenge.dto.response.AdminUserResponse;
import com.codingchallenge.service.AdminUserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminUserController {

    private final AdminUserService adminUserService;

    // =========================================================
    // GET USERS
    // =========================================================

    @GetMapping
    public List<AdminUserResponse> getUsers(

            @RequestParam(
                    required = false
            )
            String keyword,

            @RequestParam(
                    required = false,
                    defaultValue = "ALL"
            )
            String role,

            @RequestParam(
                    required = false
            )
            Boolean enabled
    ) {

        return adminUserService.getAllUsers(
                keyword,
                role,
                enabled
        );
    }

    // =========================================================
    // GET ONE
    // =========================================================

    @GetMapping("/{id}")
    public AdminUserResponse getUser(
            @PathVariable Long id
    ) {

        return adminUserService.getUserById(
                id
        );
    }

    // =========================================================
    // UPDATE ROLE
    // =========================================================

    @PutMapping("/{id}/role")
    public AdminUserResponse updateRole(
            @PathVariable Long id,
            @Valid
            @RequestBody
            AdminUserUpdateRequest request
    ) {

        return adminUserService.updateUserRole(
                id,
                request
        );
    }

    // =========================================================
    // ACTIVATE
    // =========================================================

    @PutMapping("/{id}/activate")
    public AdminUserResponse activateUser(
            @PathVariable Long id
    ) {

        return adminUserService.updateUserStatus(
                id,
                true
        );
    }

    // =========================================================
    // DEACTIVATE
    // =========================================================

    @PutMapping("/{id}/deactivate")
    public AdminUserResponse deactivateUser(
            @PathVariable Long id
    ) {

        return adminUserService.updateUserStatus(
                id,
                false
        );
    }

    // =========================================================
    // DELETE
    // =========================================================

    @DeleteMapping("/{id}")
    public void deleteUser(
            @PathVariable Long id
    ) {

        adminUserService.deleteUser(
                id
        );
    }
}