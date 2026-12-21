package com.arenaos.dto.response;

import lombok.Data;

@Data
public class LeaderboardResponse {
    private Integer rank;
    private Long userId;
    private String username;
    private String displayName;
    private String avatar;
    private String avatarUrl;
    private Long gameId;
    private String gameName;
    private Integer tournamentsPlayed;
    private Integer tournamentsWon;
    private Integer totalPoints;
    private String currentRankTier;
}
