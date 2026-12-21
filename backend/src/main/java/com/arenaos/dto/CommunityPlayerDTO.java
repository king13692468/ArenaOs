package com.arenaos.dto;

import lombok.Data;

@Data
public class CommunityPlayerDTO {
    private Long id;
    private String username;
    private String displayName;
    private String avatar;
    private String playerId;
    private String currentRankTier;

    public CommunityPlayerDTO() {}
    public CommunityPlayerDTO(Long id, String username, String displayName, String avatar, String playerId, String currentRankTier) {
        this.id = id;
        this.username = username;
        this.displayName = displayName;
        this.avatar = avatar;
        this.playerId = playerId;
        this.currentRankTier = currentRankTier;
    }
}