package com.arenaos.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class TournamentResponse {
    private Long id;
    private String title;
    private String slug;
    private Long gameId;
    private String gameName;
    private String gameCoverImage;
    private String description;
    private String coverImage;
    private String platform;
    private String mode;
    private Integer maxPlayers;
    private Integer registeredCount;
    @JsonProperty("isRegistered")
    private Boolean isRegistered;
    private Integer prizePool;
    private Integer entryFee;
    private LocalDateTime startTime;
    private LocalDateTime registrationCloseTime;
    private String rules;
    private String format;
    private String status;
    private java.util.List<ParticipantResponse> participants;
    private LocalDateTime createdAt;
}
