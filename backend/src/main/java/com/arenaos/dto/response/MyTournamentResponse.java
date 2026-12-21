package com.arenaos.dto.response;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class MyTournamentResponse {
    private Long id;
    private String title;
    private String coverImage;
    private String platform;
    private String status;
    private Integer prizePool;
    private LocalDateTime startTime;
    private LocalDateTime registeredAt;
}
