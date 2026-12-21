package com.arenaos.service;

import com.arenaos.dto.response.LeaderboardResponse;
import com.arenaos.entity.LeaderboardEntry;
import com.arenaos.entity.User;
import com.arenaos.enums.RankTier;
import com.arenaos.repository.GameRepository;
import com.arenaos.repository.LeaderboardRepository;
import com.arenaos.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class LeaderboardService {

    private final LeaderboardRepository leaderboardRepository;
    private final UserRepository userRepository;
    private final GameRepository gameRepository;

    @Transactional
    public void recordMatchResult(Long gameId, Long winnerId, Long loserId) {
        LeaderboardEntry w = getOrCreate(winnerId, gameId);
        w.setTournamentsWon(w.getTournamentsWon() + 1);
        w.setTotalPoints(w.getTotalPoints() + 3);
        w.setCurrentRankTier(computeTier(w.getTotalPoints()));
        leaderboardRepository.save(w);

        LeaderboardEntry l = getOrCreate(loserId, gameId);
        l.setTotalPoints(l.getTotalPoints() + 1);
        l.setCurrentRankTier(computeTier(l.getTotalPoints()));
        leaderboardRepository.save(l);

        // update user stats
        userRepository.findById(winnerId).ifPresent(u -> {
            u.setMatchesPlayed((u.getMatchesPlayed() == null ? 0 : u.getMatchesPlayed()) + 1);
            u.setMatchesWon((u.getMatchesWon() == null ? 0 : u.getMatchesWon()) + 1);
            u.setTotalPoints((u.getTotalPoints() == null ? 0 : u.getTotalPoints()) + 3);
            userRepository.save(u);
        });
        userRepository.findById(loserId).ifPresent(u -> {
            u.setMatchesPlayed((u.getMatchesPlayed() == null ? 0 : u.getMatchesPlayed()) + 1);
            u.setTotalPoints((u.getTotalPoints() == null ? 0 : u.getTotalPoints()) + 1);
            userRepository.save(u);
        });
    }

    @Transactional
    public void recordTournamentParticipation(Long gameId, Long userId, boolean won) {
        LeaderboardEntry e = getOrCreate(userId, gameId);
        e.setTournamentsPlayed(e.getTournamentsPlayed() + 1);
        if (won) {
            e.setTournamentsWon(e.getTournamentsWon() + 1);
            e.setTotalPoints(e.getTotalPoints() + 50);
        } else {
            e.setTotalPoints(e.getTotalPoints() + 10);
        }
        e.setCurrentRankTier(computeTier(e.getTotalPoints()));
        leaderboardRepository.save(e);
    }

    private LeaderboardEntry getOrCreate(Long userId, Long gameId) {
        return leaderboardRepository.findByUser_IdAndGame_Id(userId, gameId).orElseGet(() -> {
            LeaderboardEntry e = new LeaderboardEntry();
            com.arenaos.entity.User u = userRepository.findById(userId).orElseThrow();
            com.arenaos.entity.Game g = gameRepository.findById(gameId).orElseThrow();
            e.setUser(u);
            e.setGame(g);
            e.setTournamentsPlayed(0);
            e.setTournamentsWon(0);
            e.setTotalPoints(0);
            e.setCurrentRankTier(RankTier.BRONZE);
            return e;
        });
    }

    private RankTier computeTier(int points) {
        if (points >= 1000) return RankTier.LEGEND;
        if (points >= 500) return RankTier.DIAMOND;
        if (points >= 200) return RankTier.PLATINUM;
        if (points >= 100) return RankTier.GOLD;
        if (points >= 50) return RankTier.SILVER;
        return RankTier.BRONZE;
    }

    @Transactional(readOnly = true)
    public List<LeaderboardResponse> getLeaderboard(Long gameId) {
        List<LeaderboardEntry> list = (gameId != null)
                ? leaderboardRepository.findByGame_IdOrderByTotalPointsDesc(gameId)
                : leaderboardRepository.findAllByOrderByTotalPointsDesc();
        int[] rank = {1};
        return list.stream().map(e -> {
            LeaderboardResponse r = toResponse(e);
            r.setRank(rank[0]++);
            return r;
        }).toList();
    }

    private LeaderboardResponse toResponse(LeaderboardEntry e) {
        LeaderboardResponse r = new LeaderboardResponse();
        r.setUserId(e.getUser().getId());
        r.setUsername(e.getUser().getUsername());
        r.setDisplayName(e.getUser().getDisplayName());
        r.setAvatar(String.valueOf(e.getUser().getDisplayName().charAt(0)).toUpperCase());
        if (e.getGame() != null) {
            r.setGameId(e.getGame().getId());
            r.setGameName(e.getGame().getName());
        }
        r.setTournamentsPlayed(e.getTournamentsPlayed());
        r.setTournamentsWon(e.getTournamentsWon());
        r.setTotalPoints(e.getTotalPoints());
        r.setCurrentRankTier(e.getCurrentRankTier().name());
        return r;
    }
}
