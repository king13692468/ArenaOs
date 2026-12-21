package com.arenaos.dto.response;

import lombok.Data;

@Data
public class AuthResponse {
    private String token;
    private UserResponse user;
}
