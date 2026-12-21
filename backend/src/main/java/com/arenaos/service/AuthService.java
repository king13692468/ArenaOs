package com.arenaos.service;

import com.arenaos.dto.request.LoginRequest;
import com.arenaos.dto.request.RegisterRequest;
import com.arenaos.dto.request.ForgotPasswordRequest;
import com.arenaos.dto.request.ResetPasswordRequest;
import com.arenaos.dto.response.AuthResponse;
import com.arenaos.dto.response.UserResponse;
import com.arenaos.entity.User;
import com.arenaos.enums.Role;
import com.arenaos.exception.BadRequestException;
import com.arenaos.exception.NotFoundException;
import com.arenaos.exception.UnauthorizedException;
import com.arenaos.repository.UserRepository;
import com.arenaos.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;
import java.util.Random;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;

    public AuthResponse register(RegisterRequest req) {
        if (userRepository.findByEmail(req.getEmail()).isPresent()) {
            throw new BadRequestException("Email already in use");
        }
        if (userRepository.findByUsername(req.getUsername()).isPresent()) {
            throw new BadRequestException("Username taken");
        }
        User user = User.builder()
                .playerId("AOS-" + String.format("%06d", Math.abs(req.getUsername().hashCode()) % 1000000))
                .username(req.getUsername())
                .displayName(req.getUsername())
                .email(req.getEmail())
                .passwordHash(passwordEncoder.encode(req.getPassword()))
                .role(Role.PLAYER)
                .build();
        // ensure unique-ish player_id
        if (userRepository.findByPlayerId(user.getPlayerId()).isPresent()) {
            user.setPlayerId("AOS-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
        }
        try {
            user = userRepository.save(user);
        } catch (DataIntegrityViolationException e) {
            throw new BadRequestException("Email or username already in use");
        }
        return toAuthResponse(user);
    }

    public AuthResponse login(LoginRequest req) {
        User user = userRepository.findByEmail(req.getEmail())
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password"));
        if (!passwordEncoder.matches(req.getPassword(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid email or password");
        }
        user.setLastLoginAt(java.time.LocalDateTime.now());
        userRepository.save(user);
        return toAuthResponse(user);
    }

    public UserResponse me(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("User not found"));
        return toUserResponse(user);
    }

    @Transactional
    public String forgotPassword(ForgotPasswordRequest req) {
        User user = userRepository.findByEmail(req.getEmail())
                .orElseThrow(() -> new BadRequestException("If the email exists, a reset link has been sent"));

        // Generate a random reset token (32 chars)
        String token = UUID.randomUUID().toString().replace("-", "").substring(0, 32);

        // Store token with expiry (1 hour from now)
        String expiry = java.time.LocalDateTime.now().plusHours(1).toString();
        user.setPasswordResetToken(token);
        user.setPasswordResetTokenExpiry(java.time.LocalDateTime.parse(expiry));
        userRepository.save(user);

        // TODO: Send actual email with reset link
        // The link would be: ${BASE_URL}/auth/reset-password?token=${token}
        System.out.println("[AUTH] Password reset token for " + req.getEmail() + ": " + token);
        System.out.println("[AUTH] Reset link: http://localhost:8080/auth/reset-password?token=" + token);

        return token;
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest req) {
        String token = req.getToken();
        String newPassword = req.getPassword();

        User user = userRepository.findByPasswordResetToken(token)
                .orElseThrow(() -> new BadRequestException("Invalid or expired reset token"));

        if (user.getPasswordResetTokenExpiry().isBefore(java.time.LocalDateTime.now())) {
            throw new BadRequestException("Reset token has expired");
        }

        // Encode and set the new password
        user.setPasswordHash(passwordEncoder.encode(newPassword));

        // Clear the reset token
        user.setPasswordResetToken(null);
        user.setPasswordResetTokenExpiry(null);

        userRepository.save(user);
    }

    private AuthResponse toAuthResponse(User user) {
        String token = tokenProvider.generateToken(user.getId(), user.getUsername(), user.getRole().name());
        AuthResponse res = new AuthResponse();
        res.setToken(token);
        res.setUser(toUserResponse(user));
        return res;
    }

    private UserResponse toUserResponse(User user) {
        UserResponse r = new UserResponse();
        r.setId(user.getId());
        r.setPlayerId(user.getPlayerId());
        r.setUsername(user.getUsername());
        r.setDisplayName(user.getDisplayName());
        r.setEmail(user.getEmail());
        r.setRole(user.getRole().name());
        r.setCreatedAt(user.getCreatedAt());
        return r;
    }
}
