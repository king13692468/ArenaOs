package com.arenaos.dto.response;

import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
public class PlayerProfileResponse {
    private Long id;
    private String playerId;
    private String username;
    private String displayName;
    private String role;
    private LocalDateTime createdAt;
    private Integer tournamentsPlayed;
    private Integer tournamentsWon;
    private Integer matchesPlayed;
    private Integer matchesWon;
    private Integer totalPoints;
    private String currentRankTier;
    private List<MatchResponse> recentMatches;
}
