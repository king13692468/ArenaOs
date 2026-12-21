package com.arenaos.service;

import com.arenaos.dto.response.PlatformStatsResponse;
import com.arenaos.enums.Role;
import com.arenaos.repository.GameRepository;
import com.arenaos.repository.TournamentRepository;
import com.arenaos.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class StatsService {

    private final TournamentRepository tournamentRepository;
    private final UserRepository userRepository;
    private final GameRepository gameRepository;

    public PlatformStatsResponse getStats() {
        long totalTournaments = tournamentRepository.count();
        long totalPlayers = userRepository.countByRole(Role.PLAYER);
        long totalPrizePool = tournamentRepository.sumPrizePool();
        long totalGames = gameRepository.count();
        System.out.println("Stats requested: Games=" + totalGames + ", Tournaments=" + totalTournaments + ", Players=" + totalPlayers + ", PrizePool=" + totalPrizePool);
        return new PlatformStatsResponse(totalTournaments, totalPlayers, totalPrizePool, totalGames);
    }
}
