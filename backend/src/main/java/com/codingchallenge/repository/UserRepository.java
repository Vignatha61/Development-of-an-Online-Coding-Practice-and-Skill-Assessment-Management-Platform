package com.codingchallenge.repository;

import com.codingchallenge.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository
        extends JpaRepository<User, Long> {

    // =========================================================
    // AUTHENTICATION
    // =========================================================

    Optional<User> findByEmail(
            String email
    );

    Optional<User> findByUsername(
            String username
    );

    boolean existsByEmail(
            String email
    );

    boolean existsByUsername(
            String username
    );

    // =========================================================
    // ADMIN USER MANAGEMENT
    // =========================================================

    List<User> findAllByOrderByIdAsc();

    // =========================================================
    // ADMIN SEARCH
    // =========================================================

    List<User>
    findByUsernameContainingIgnoreCaseOrEmailContainingIgnoreCaseOrFullNameContainingIgnoreCase(
            String username,
            String email,
            String fullName
    );
}