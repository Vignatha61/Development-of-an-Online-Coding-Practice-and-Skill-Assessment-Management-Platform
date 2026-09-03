package com.codingchallenge.entity;

import com.codingchallenge.enums.Role;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String fullName;

    @Column(nullable = false, unique = true)
    private String username;

    @Column(nullable = false, unique = true)
    private String email;

    @JsonIgnore
    @Column(nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    // =========================================================
    // XP
    // =========================================================
    //
    // Every newly registered user starts with 200 XP.
    // Successful submissions can increase this value.
    //
    // IMPORTANT:
    // The registration service should continue creating users
    // with the default value of 200.
    // =========================================================

    @Builder.Default
    @Column(nullable = false)
    private Integer xp = 200;

    // =========================================================
    // ADD XP
    // =========================================================

    public void addXp(int amount) {

        if (amount <= 0) {
            return;
        }

        if (this.xp == null) {
            this.xp = 200;
        }

        this.xp += amount;
    }
}