package com.arenaos.repository;

import com.arenaos.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    Optional<User> findByUsername(String username);
    Optional<User> findByPlayerId(String playerId);
    Optional<User> findByPasswordResetToken(String token);
    boolean existsByEmail(String email);
    boolean existsByUsername(String username);
    boolean existsByRole(com.arenaos.enums.Role role);
    long countByRole(com.arenaos.enums.Role role);
    List<User> findByRoleNot(com.arenaos.enums.Role role);

    @Query("SELECT u FROM User u WHERE LOWER(u.username) LIKE LOWER(CONCAT('%', ?1, '%')) OR LOWER(u.displayName) LIKE LOWER(CONCAT('%', ?1, '%')) OR LOWER(u.playerId) LIKE LOWER(CONCAT('%', ?1, '%'))")
    List<User> searchUsers(String q);
}
