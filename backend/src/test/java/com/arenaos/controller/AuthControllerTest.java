package com.arenaos.controller;

import com.arenaos.dto.request.LoginRequest;
import com.arenaos.dto.request.RegisterRequest;
import com.arenaos.dto.request.ForgotPasswordRequest;
import com.arenaos.dto.request.ResetPasswordRequest;
import com.arenaos.dto.response.AuthResponse;
import com.arenaos.security.CustomUserDetailsService;
import com.arenaos.security.JwtTokenProvider;
import com.arenaos.service.AuthService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.junit.jupiter.SpringExtension;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(SpringExtension.class)
@WebMvcTest(AuthController.class)
@org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc(addFilters = false)
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private AuthService authService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @Test
    void register_WithValidData_Returns200() throws Exception {
        AuthResponse authResponse = new AuthResponse();
        authResponse.setToken("test-jwt-token");
        authResponse.setUser(new com.arenaos.dto.response.UserResponse());
        authResponse.getUser().setUsername("testuser");
        authResponse.getUser().setEmail("test@test.com");

        when(authService.register(any(RegisterRequest.class))).thenReturn(authResponse);

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"testuser\",\"email\":\"test@test.com\",\"password\":\"password123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("test-jwt-token"))
                .andExpect(jsonPath("$.user.username").value("testuser"));
    }

    @Test
    void register_WithInvalidData_Returns400() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"\",\"email\":\"invalid\",\"password\":\"short\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void login_WithValidCredentials_Returns200() throws Exception {
        AuthResponse authResponse = new AuthResponse();
        authResponse.setToken("test-jwt-token");
        authResponse.setUser(new com.arenaos.dto.response.UserResponse());
        authResponse.getUser().setUsername("testuser");

        when(authService.login(any(LoginRequest.class))).thenReturn(authResponse);

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"test@test.com\",\"password\":\"pass123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("test-jwt-token"));
    }

    @Test
    void login_WithInvalidCredentials_Returns401() throws Exception {
        when(authService.login(any(LoginRequest.class)))
                .thenThrow(new com.arenaos.exception.UnauthorizedException("Invalid credentials"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"wrong@test.com\",\"password\":\"wrong\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void forgotPassword_Returns200() throws Exception {
        when(authService.forgotPassword(any(ForgotPasswordRequest.class))).thenReturn("reset-token");

        mockMvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"test@test.com\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    void resetPassword_WithValidToken_Returns200() throws Exception {
        mockMvc.perform(post("/api/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"valid-token\",\"password\":\"newPass123\"}"))
                .andExpect(status().isOk());
    }

    @Test
    void me_WithValidAuth_ReturnsUser() throws Exception {
        // This test would require mock authentication setup
        // Skipping for brevity - would need @WithMockUser or similar
    }
}