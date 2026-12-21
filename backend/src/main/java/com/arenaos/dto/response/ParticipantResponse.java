package com.arenaos.dto.response;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class ParticipantResponse {
    private Long id;
    private String displayName;
    private String playerId;
    private LocalDateTime registeredAt;
}
