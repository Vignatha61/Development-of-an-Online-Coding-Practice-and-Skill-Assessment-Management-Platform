package com.codingchallenge.service.impl;

import com.codingchallenge.dto.request.AdminUserUpdateRequest;
import com.codingchallenge.dto.response.AdminUserResponse;
import com.codingchallenge.entity.User;
import com.codingchallenge.exception.ResourceNotFoundException;
import com.codingchallenge.repository.UserRepository;
import com.codingchallenge.service.AdminUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class AdminUserServiceImpl implements AdminUserService {

    private final UserRepository userRepository;

    // =========================================================
    // GET ALL USERS
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public List<AdminUserResponse> getAllUsers(
            String keyword,
            String role,
            Boolean enabled
    ) {

        List<User> users;

        if (keyword != null && !keyword.trim().isEmpty()) {

            String search = keyword.trim();

            users = userRepository
                    .findByUsernameContainingIgnoreCaseOrEmailContainingIgnoreCaseOrFullNameContainingIgnoreCase(
                            search,
                            search,
                            search
                    );

        } else {

            users = userRepository
                    .findAllByOrderByIdAsc();
        }

        return users.stream()
                .filter(user -> matchesRole(user, role))
                .filter(user -> matchesEnabled(user, enabled))
                .map(this::mapToResponse)
                .toList();
    }

    // =========================================================
    // GET ONE USER
    // =========================================================

    @Override
    @Transactional(readOnly = true)
    public AdminUserResponse getUserById(Long userId) {

        User user = findUser(userId);

        return mapToResponse(user);
    }

    // =========================================================
    // UPDATE ROLE
    // =========================================================

    @Override
    public AdminUserResponse updateUserRole(
            Long userId,
            AdminUserUpdateRequest request
    ) {

        if (request == null ||
                request.getRole() == null ||
                request.getRole().isBlank()) {

            throw new IllegalArgumentException(
                    "Role is required."
            );
        }

        User user = findUser(userId);
        User currentAdmin = getAuthenticatedUser();

        String newRole =
                request.getRole()
                        .trim()
                        .toUpperCase();

        if (!"USER".equals(newRole) &&
                !"ADMIN".equals(newRole)) {

            throw new IllegalArgumentException(
                    "Invalid role. Allowed roles: USER, ADMIN."
            );
        }

        // -----------------------------------------------------
        // Prevent removing own admin role
        // -----------------------------------------------------

        if (sameUser(currentAdmin, user) &&
                !"ADMIN".equals(newRole)) {

            throw new IllegalStateException(
                    "You cannot remove your own ADMIN role."
            );
        }

        setRole(user, newRole);

        user = userRepository.save(user);

        return mapToResponse(user);
    }

    // =========================================================
    // UPDATE STATUS
    // =========================================================

    @Override
    public AdminUserResponse updateUserStatus(
            Long userId,
            boolean enabled
    ) {

        User user = findUser(userId);
        User currentAdmin = getAuthenticatedUser();

        // -----------------------------------------------------
        // Prevent self deactivation
        // -----------------------------------------------------

        if (sameUser(currentAdmin, user)) {

            throw new IllegalStateException(
                    "You cannot change your own account status."
            );
        }

        setEnabled(user, enabled);

        user = userRepository.save(user);

        return mapToResponse(user);
    }

    // =========================================================
    // DELETE USER
    // =========================================================

    @Override
    public void deleteUser(Long userId) {

        User user = findUser(userId);
        User currentAdmin = getAuthenticatedUser();

        if (sameUser(currentAdmin, user)) {

            throw new IllegalStateException(
                    "You cannot delete your own account."
            );
        }

        userRepository.delete(user);
    }

    // =========================================================
    // FIND USER
    // =========================================================

    private User findUser(Long userId) {

        if (userId == null) {

            throw new IllegalArgumentException(
                    "User ID is required."
            );
        }

        return userRepository
                .findById(userId)
                .orElseThrow(
                        () -> new ResourceNotFoundException(
                                "User not found."
                        )
                );
    }

    // =========================================================
    // ROLE FILTER
    // =========================================================

    private boolean matchesRole(
            User user,
            String role
    ) {

        if (role == null ||
                role.isBlank() ||
                "ALL".equalsIgnoreCase(role)) {

            return true;
        }

        String currentRole =
                getRole(user);

        return currentRole != null &&
                currentRole.equalsIgnoreCase(role);
    }

    // =========================================================
    // ENABLED FILTER
    // =========================================================

    private boolean matchesEnabled(
            User user,
            Boolean enabled
    ) {

        if (enabled == null) {
            return true;
        }

        Boolean currentEnabled =
                getEnabled(user);

        return currentEnabled != null &&
                currentEnabled.equals(enabled);
    }

    // =========================================================
    // CURRENT AUTHENTICATED USER
    // =========================================================

    private User getAuthenticatedUser() {

        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        if (authentication == null ||
                !authentication.isAuthenticated() ||
                authentication.getName() == null ||
                authentication.getName().isBlank()) {

            throw new SecurityException(
                    "User is not authenticated."
            );
        }

        String identity =
                authentication.getName();

        return userRepository
                .findByUsername(identity)
                .orElseGet(
                        () ->
                                userRepository
                                        .findByEmail(identity)
                                        .orElseThrow(
                                                () ->
                                                        new ResourceNotFoundException(
                                                                "Authenticated user not found."
                                                        )
                                        )
                );
    }

    // =========================================================
    // SAME USER
    // =========================================================

    private boolean sameUser(
            User first,
            User second
    ) {

        if (first == null || second == null) {
            return false;
        }

        if (first.getId() == null ||
                second.getId() == null) {

            return false;
        }

        return first.getId()
                .equals(second.getId());
    }

    // =========================================================
    // MAP RESPONSE
    // =========================================================

    private AdminUserResponse mapToResponse(
            User user
    ) {

        return AdminUserResponse
                .builder()
                .id(
                        user.getId()
                )
                .username(
                        user.getUsername()
                )
                .email(
                        user.getEmail()
                )
                .fullName(
                        getStringProperty(
                                user,
                                "fullName",
                                "name"
                        )
                )
                .role(
                        getRole(user)
                )
                .enabled(
                        getEnabled(user)
                )
                .createdAt(
                        getLocalDateTimeProperty(
                                user,
                                "createdAt",
                                "createdDate"
                        )
                )
                .updatedAt(
                        getLocalDateTimeProperty(
                                user,
                                "updatedAt",
                                "updatedDate"
                        )
                )
                .build();
    }

    // =========================================================
    // ROLE GETTER
    // =========================================================

    private String getRole(User user) {

        Object value =
                getProperty(
                        user,
                        "role"
                );

        if (value == null) {
            return null;
        }

        return value.toString();
    }

    // =========================================================
    // ROLE SETTER
    // =========================================================

    private void setRole(
            User user,
            String role
    ) {

        // -----------------------------------------------------
        // Try setRole(String)
        // -----------------------------------------------------

        Method[] methods =
                user.getClass()
                        .getMethods();

        for (Method method : methods) {

            if (!"setRole".equals(method.getName()) ||
                    method.getParameterCount() != 1) {

                continue;
            }

            Class<?> type =
                    method.getParameterTypes()[0];

            try {

                Object converted =
                        convertValue(
                                role,
                                type
                        );

                method.invoke(
                        user,
                        converted
                );

                return;

            } catch (Exception ignored) {
                // try next supported method/field
            }
        }

        // -----------------------------------------------------
        // Try field directly
        // -----------------------------------------------------

        setFieldValue(
                user,
                "role",
                role
        );
    }

    // =========================================================
    // ENABLED GETTER
    // =========================================================

    private Boolean getEnabled(
            User user
    ) {

        Object value =
                getProperty(
                        user,
                        "enabled"
                );

        if (value == null) {
            return null;
        }

        if (value instanceof Boolean booleanValue) {
            return booleanValue;
        }

        return Boolean.valueOf(
                value.toString()
        );
    }

    // =========================================================
    // ENABLED SETTER
    // =========================================================

    private void setEnabled(
            User user,
            boolean enabled
    ) {

        Method[] methods =
                user.getClass()
                        .getMethods();

        for (Method method : methods) {

            if (!"setEnabled".equals(method.getName()) ||
                    method.getParameterCount() != 1) {

                continue;
            }

            Class<?> type =
                    method.getParameterTypes()[0];

            try {

                Object converted =
                        convertBooleanValue(
                                enabled,
                                type
                        );

                method.invoke(
                        user,
                        converted
                );

                return;

            } catch (Exception ignored) {
                // try field
            }
        }

        setFieldValue(
                user,
                "enabled",
                enabled
        );
    }

    // =========================================================
    // GENERIC PROPERTY GETTER
    // =========================================================

    private Object getProperty(
            Object object,
            String propertyName
    ) {

        if (object == null) {
            return null;
        }

        // -----------------------------------------------------
        // Getter method
        // -----------------------------------------------------

        String suffix =
                Character.toUpperCase(
                        propertyName.charAt(0)
                ) +
                        propertyName.substring(1);

        String[] getterNames = {
                "get" + suffix,
                "is" + suffix
        };

        for (String getterName : getterNames) {

            try {

                Method method =
                        object.getClass()
                                .getMethod(
                                        getterName
                                );

                return method.invoke(
                        object
                );

            } catch (Exception ignored) {
                // try next getter
            }
        }

        // -----------------------------------------------------
        // Field
        // -----------------------------------------------------

        Class<?> currentClass =
                object.getClass();

        while (currentClass != null) {

            try {

                Field field =
                        currentClass.getDeclaredField(
                                propertyName
                        );

                field.setAccessible(
                        true
                );

                return field.get(
                        object
                );

            } catch (Exception ignored) {

                currentClass =
                        currentClass.getSuperclass();
            }
        }

        return null;
    }

    // =========================================================
    // STRING PROPERTY
    // =========================================================

    private String getStringProperty(
            Object object,
            String... propertyNames
    ) {

        for (String propertyName :
                propertyNames) {

            Object value =
                    getProperty(
                            object,
                            propertyName
                    );

            if (value != null) {

                return value.toString();
            }
        }

        return null;
    }

    // =========================================================
    // LOCAL DATE TIME PROPERTY
    // =========================================================

    private LocalDateTime getLocalDateTimeProperty(
            Object object,
            String... propertyNames
    ) {

        for (String propertyName :
                propertyNames) {

            Object value =
                    getProperty(
                            object,
                            propertyName
                    );

            if (value instanceof LocalDateTime dateTime) {

                return dateTime;
            }
        }

        return null;
    }

    // =========================================================
    // SET FIELD VALUE
    // =========================================================

    private void setFieldValue(
            Object object,
            String fieldName,
            Object value
    ) {

        Class<?> currentClass =
                object.getClass();

        while (currentClass != null) {

            try {

                Field field =
                        currentClass.getDeclaredField(
                                fieldName
                        );

                field.setAccessible(
                        true
                );

                Object converted =
                        convertValue(
                                value,
                                field.getType()
                        );

                field.set(
                        object,
                        converted
                );

                return;

            } catch (NoSuchFieldException ignored) {

                currentClass =
                        currentClass.getSuperclass();

            } catch (Exception exception) {

                throw new IllegalStateException(
                        "Unable to update " +
                                fieldName +
                                " on User entity.",
                        exception
                );
            }
        }

        throw new IllegalStateException(
                "User entity does not contain field: " +
                        fieldName
        );
    }

    // =========================================================
    // VALUE CONVERTER
    // =========================================================

    private Object convertValue(
            Object value,
            Class<?> targetType
    ) {

        if (value == null) {
            return null;
        }

        if (targetType.isAssignableFrom(
                value.getClass()
        )) {

            return value;
        }

        if (targetType == String.class) {

            return value.toString();
        }

        if (targetType.isEnum()) {

            @SuppressWarnings(
                    {"rawtypes", "unchecked"}
            )
            Class<? extends Enum> enumType =
                    (Class<? extends Enum>)
                            targetType;

            return Enum.valueOf(
                    enumType,
                    value.toString()
                            .trim()
                            .toUpperCase()
            );
        }

        return value;
    }

    // =========================================================
    // BOOLEAN CONVERTER
    // =========================================================

    private Object convertBooleanValue(
            boolean value,
            Class<?> targetType
    ) {

        if (targetType == boolean.class ||
                targetType == Boolean.class) {

            return value;
        }

        if (targetType == String.class) {

            return Boolean.toString(
                    value
            );
        }

        return value;
    }
}