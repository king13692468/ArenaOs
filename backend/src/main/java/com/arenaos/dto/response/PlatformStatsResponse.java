package com.arenaos.dto.response;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PlatformStatsResponse {
    private long totalTournaments;
    private long totalPlayers;
    private long totalPrizePool;
    private long totalGames;
}
