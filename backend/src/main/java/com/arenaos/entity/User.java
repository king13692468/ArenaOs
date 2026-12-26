package com.arenaos.entity;

import com.arenaos.enums.Role;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;

@Entity
@Table(name = "app_user", uniqueConstraints = {
        @UniqueConstraint(columnNames = "username"),
        @UniqueConstraint(columnNames = "email"),
        @UniqueConstraint(columnNames = "player_id")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "player_id", nullable = false, length = 20)
    private String playerId;

    @Column(nullable = false, length = 50)
    private String username;

    @Column(name = "display_name", length = 80)
    private String displayName;

    @Column(nullable = false, length = 120)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role = Role.PLAYER;

    @Column(name = "theme_preference", length = 10)
    private String themePreference = "DARK";

    @Column(name = "account_status", length = 20)
    private String accountStatus = "ACTIVE";

    // Phase 3 hooks
    @Column(columnDefinition = "TEXT")
    private String bio;

    @Column(length = 80)
    private String country;
    
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "notification_prefs", columnDefinition = "JSON")
    private String notificationPrefs;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "privacy_prefs", columnDefinition = "JSON")
    private String privacyPrefs;

    @Column(name = "friend_request_policy", length = 20)
    private String friendRequestPolicy = "EVERYONE";

    @Column(name = "friend_count")
    private Integer friendCount = 0;

    @Column(name = "tournaments_played")
    private Integer tournamentsPlayed = 0;

    @Column(name = "tournaments_won")
    private Integer tournamentsWon = 0;

    @Column(name = "matches_played")
    private Integer matchesPlayed = 0;

    @Column(name = "matches_won")
    private Integer matchesWon = 0;

    @Column(name = "total_points")
    private Integer totalPoints = 0;

    @Column(name = "current_rank_tier", length = 30)
    private String currentRankTier;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "last_login_at")
    private LocalDateTime lastLoginAt;

    @Column(name = "password_reset_token", length = 100)
    private String passwordResetToken;

    @Column(name = "password_reset_token_expiry")
    private LocalDateTime passwordResetTokenExpiry;
}
