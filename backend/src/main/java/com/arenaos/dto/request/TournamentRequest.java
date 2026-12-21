package com.arenaos.dto.request;

import com.arenaos.enums.Mode;
import com.arenaos.enums.Platform;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class TournamentRequest {
    @NotBlank
    private String title;

    @NotNull
    private Long gameId;

    private String description;
    private String coverImage;
    private Platform platform;
    private Mode mode;
    private Integer maxPlayers;
    private Integer prizePool;
    private LocalDateTime startTime;
    private LocalDateTime registrationCloseTime;
    private String rules;
    private String format;
    private String status; // draft/publish
}
