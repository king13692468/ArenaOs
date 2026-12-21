package com.arenaos.dto;

public class FriendRequestDTO {
    private Long id;
    private Long senderId;
    private Long receiverId;
    private String status;
    private String createdAt;
    private String senderUsername;
    private String senderDisplayName;

    public FriendRequestDTO() {}
    public FriendRequestDTO(Long id, Long senderId, Long receiverId, String status, String senderUsername, String senderDisplayName) {
        this.id = id;
        this.senderId = senderId;
        this.receiverId = receiverId;
        this.status = status;
        this.senderUsername = senderUsername;
        this.senderDisplayName = senderDisplayName;
    }
    // getters/setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getSenderId() { return senderId; }
    public void setSenderId(Long senderId) { this.senderId = senderId; }
    public Long getReceiverId() { return receiverId; }
    public void setReceiverId(Long receiverId) { this.receiverId = receiverId; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
    public String getSenderUsername() { return senderUsername; }
    public void setSenderUsername(String senderUsername) { this.senderUsername = senderUsername; }
    public String getSenderDisplayName() { return senderDisplayName; }
    public void setSenderDisplayName(String senderDisplayName) { this.senderDisplayName = senderDisplayName; }
}