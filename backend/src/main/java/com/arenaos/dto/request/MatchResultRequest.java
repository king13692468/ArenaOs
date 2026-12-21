package com.arenaos.dto.request;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class MatchResultRequest {
    private Integer score1;
    private Integer score2;
    private Long winnerId;
    private String status; // LIVE or COMPLETED
}
