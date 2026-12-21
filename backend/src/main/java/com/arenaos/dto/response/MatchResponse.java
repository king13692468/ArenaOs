package com.arenaos.dto.response;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class MatchResponse {
    private Long id;
    private Long tournamentId;
    private Integer round;
    private Integer matchNumber;
    private Long player1Id;
    private String player1Name;
    private Long player2Id;
    private String player2Name;
    private LocalDateTime scheduledAt;
    private String status;
    private Integer score1;
    private Integer score2;
    private Long winnerId;
    private String winnerName;
}
