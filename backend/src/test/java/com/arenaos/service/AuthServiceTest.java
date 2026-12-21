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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import org.mockito.Mockito;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtTokenProvider jwtTokenProvider;

    @InjectMocks
    private AuthService authService;

    private User testUser;
    private RegisterRequest registerRequest;
    private LoginRequest loginRequest;

    @BeforeEach
    void setUp() {
        testUser = new User();
        testUser.setId(1L);
        testUser.setPlayerId("AOS-000001");
        testUser.setUsername("testuser");
        testUser.setDisplayName("Test User");
        testUser.setEmail("test@example.com");
        testUser.setPasswordHash("encodedPassword");
        testUser.setRole(Role.PLAYER);

        registerRequest = new RegisterRequest();
        registerRequest.setUsername("testuser");
        registerRequest.setEmail("test@example.com");
        registerRequest.setPassword("password123");

        loginRequest = new LoginRequest();
        loginRequest.setEmail("test@example.com");
        loginRequest.setPassword("password123");
    }

    @Test
    void register_WithValidData_ReturnsAuthResponse() {
        when(userRepository.findByEmail(anyString())).thenReturn(Optional.empty());
        when(userRepository.findByUsername(anyString())).thenReturn(Optional.empty());
        when(userRepository.findByPlayerId(anyString())).thenReturn(Optional.empty());
        when(passwordEncoder.encode(anyString())).thenReturn("encodedPassword");
        when(userRepository.save(any(User.class))).thenReturn(testUser);
        doReturn("test-jwt-token").when(jwtTokenProvider).generateToken(anyLong(), anyString(), anyString());

        AuthResponse response = authService.register(registerRequest);

        assertNotNull(response);
        assertEquals("test-jwt-token", response.getToken());
        assertNotNull(response.getUser());
        assertEquals("testuser", response.getUser().getUsername());
        verify(userRepository).save(any(User.class));
    }

    @Test
    void register_WithExistingEmail_ThrowsBadRequestException() {
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));

        assertThrows(BadRequestException.class, () -> authService.register(registerRequest));
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void register_WithExistingUsername_ThrowsBadRequestException() {
        when(userRepository.findByEmail(anyString())).thenReturn(Optional.empty());
        when(userRepository.findByUsername("testuser")).thenReturn(Optional.of(testUser));

        assertThrows(BadRequestException.class, () -> authService.register(registerRequest));
    }

    @Test
    void login_WithValidCredentials_ReturnsAuthResponse() {
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        when(passwordEncoder.matches("password123", "encodedPassword")).thenReturn(true);
        when(jwtTokenProvider.generateToken(1L, "testuser", "PLAYER")).thenReturn("test-jwt-token");

        AuthResponse response = authService.login(loginRequest);

        assertNotNull(response);
        assertEquals("test-jwt-token", response.getToken());
        assertEquals("testuser", response.getUser().getUsername());
    }

    @Test
    void login_WithInvalidEmail_ThrowsUnauthorizedException() {
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.empty());

        assertThrows(UnauthorizedException.class, () -> authService.login(loginRequest));
    }

    @Test
    void login_WithInvalidPassword_ThrowsUnauthorizedException() {
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));
        when(passwordEncoder.matches("password123", "encodedPassword")).thenReturn(false);

        assertThrows(UnauthorizedException.class, () -> authService.login(loginRequest));
    }

    @Test
    void me_WithValidUserId_ReturnsUserResponse() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));

        UserResponse response = authService.me(1L);

        assertNotNull(response);
        assertEquals(1L, response.getId());
        assertEquals("testuser", response.getUsername());
        assertEquals("test@example.com", response.getEmail());
    }

    @Test
    void me_WithInvalidUserId_ThrowsNotFoundException() {
        when(userRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(NotFoundException.class, () -> authService.me(999L));
    }

    @Test
    void forgotPassword_WithExistingEmail_ReturnsToken() {
        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(testUser));

        ForgotPasswordRequest request = new ForgotPasswordRequest();
        request.setEmail("test@example.com");
        String token = authService.forgotPassword(request);

        assertNotNull(token);
        assertEquals(32, token.length());
    }

    @Test
    void forgotPassword_WithNonExistingEmail_ThrowsBadRequestException() {
        when(userRepository.findByEmail("unknown@example.com")).thenReturn(Optional.empty());

        ForgotPasswordRequest request = new ForgotPasswordRequest();
        request.setEmail("unknown@example.com");

        assertThrows(BadRequestException.class, () -> authService.forgotPassword(request));
    }

    @Test
    void resetPassword_WithValidToken_UpdatesPassword() {
        ResetPasswordRequest request = new ResetPasswordRequest();
        request.setToken("reset-token");
        request.setPassword("newPassword123");
        testUser.setPasswordResetTokenExpiry(java.time.LocalDateTime.now().plusHours(1));
        when(userRepository.findByPasswordResetToken("reset-token")).thenReturn(Optional.of(testUser));
        when(passwordEncoder.encode("newPassword123")).thenReturn("newEncodedPassword");

        authService.resetPassword(request);

        verify(userRepository).save(argThat(user ->
            user.getPasswordHash().equals("newEncodedPassword")));
    }

    @Test
    void resetPassword_WithInvalidToken_ThrowsBadRequestException() {
        ResetPasswordRequest request = new ResetPasswordRequest();
        request.setToken("invalid-token");
        request.setPassword("newPassword123");
        when(userRepository.findByPasswordResetToken("invalid-token")).thenReturn(Optional.empty());

        assertThrows(BadRequestException.class, () -> authService.resetPassword(request));
    }
}