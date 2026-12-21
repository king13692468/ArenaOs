package com.arenaos.dto.response;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class UserResponse {
    private Long id;
    private String playerId;
    private String username;
    private String displayName;
    private String email;
    private String role;
    private LocalDateTime createdAt;
}
