package com.arenaos.dto;

public class UserSearchResultDTO {
    private Long userId;
    private String username;
    private String displayName;
    private String playerId;

    public UserSearchResultDTO() {}
    public UserSearchResultDTO(Long userId, String username, String displayName, String playerId) {
        this.userId = userId;
        this.username = username;
        this.displayName = displayName;
        this.playerId = playerId;
    }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }
    public String getPlayerId() { return playerId; }
    public void setPlayerId(String playerId) { this.playerId = playerId; }
}