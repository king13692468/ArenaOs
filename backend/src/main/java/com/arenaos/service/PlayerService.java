package com.arenaos.service;

import com.arenaos.dto.response.MatchResponse;
import com.arenaos.dto.response.PlayerProfileResponse;
import com.arenaos.entity.LeaderboardEntry;
import com.arenaos.entity.User;
import com.arenaos.exception.NotFoundException;
import com.arenaos.repository.LeaderboardRepository;
import com.arenaos.repository.MatchRepository;
import com.arenaos.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class PlayerService {

    private final UserRepository userRepository;
    private final MatchRepository matchRepository;
    private final MatchService matchService;
    private final LeaderboardRepository leaderboardRepository;

    @Transactional(readOnly = true)
    public PlayerProfileResponse getProfile(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new NotFoundException("Player not found"));
        PlayerProfileResponse r = new PlayerProfileResponse();
        r.setId(user.getId());
        r.setPlayerId(user.getPlayerId());
        r.setUsername(user.getUsername());
        r.setDisplayName(user.getDisplayName());
        r.setRole(user.getRole().name());
        r.setCreatedAt(user.getCreatedAt());

        List<LeaderboardEntry> entries = leaderboardRepository.findAll().stream()
                .filter(e -> e.getUser().getId().equals(user.getId())).toList();
        int tp = entries.stream().mapToInt(e -> e.getTournamentsPlayed() == null ? 0 : e.getTournamentsPlayed()).sum();
        int tw = entries.stream().mapToInt(e -> e.getTournamentsWon() == null ? 0 : e.getTournamentsWon()).sum();
        int pts = entries.stream().mapToInt(e -> e.getTotalPoints() == null ? 0 : e.getTotalPoints()).sum();
        String tier = entries.isEmpty() ? "BRONZE" : entries.get(0).getCurrentRankTier().name();

        r.setTournamentsPlayed(tp);
        r.setTournamentsWon(tw);
        r.setMatchesPlayed(user.getMatchesPlayed());
        r.setMatchesWon(user.getMatchesWon());
        r.setTotalPoints(pts);
        r.setCurrentRankTier(tier);

        List<MatchResponse> matches = matchService.listByUser(user.getId());
        r.setRecentMatches(matches);
        return r;
    }
}
