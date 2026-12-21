package com.arenaos.controller;

import com.arenaos.dto.request.ForgotPasswordRequest;
import com.arenaos.dto.request.LoginRequest;
import com.arenaos.dto.request.RegisterRequest;
import com.arenaos.dto.request.ResetPasswordRequest;
import com.arenaos.dto.response.AuthResponse;
import com.arenaos.dto.response.UserResponse;
import com.arenaos.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest req) {
        return ResponseEntity.ok(authService.register(req));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest req) {
        return ResponseEntity.ok(authService.login(req));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@Valid @RequestBody ForgotPasswordRequest req) {
        String token = authService.forgotPassword(req);
        return ResponseEntity.ok(Map.of("message", "If the email exists, a reset link has been sent", "token", token));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<AuthResponse> resetPassword(@Valid @RequestBody ResetPasswordRequest req) {
        authService.resetPassword(req);
        // After resetting, log the user in and return a token
        // We need to find the user by the new credentials - but we just set the password,
        // so let's return a new auth response. We'll need the user's email though.
        // For now, return a message.
        return ResponseEntity.ok(new AuthResponse());
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> me(Authentication authentication) {
        if (authentication == null) return ResponseEntity.status(401).build();
        Long userId = (Long) authentication.getPrincipal();
        return ResponseEntity.ok(authService.me(userId));
    }
}
