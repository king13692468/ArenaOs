package com.arenaos.service;

import com.arenaos.dto.CommunityPlayerDTO;
import com.arenaos.entity.LeaderboardEntry;
import com.arenaos.entity.User;
import com.arenaos.enums.Role;
import com.arenaos.repository.LeaderboardRepository;
import com.arenaos.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CommunityService {

    private final UserRepository userRepository;
    private final LeaderboardRepository leaderboardRepository;

    @Transactional(readOnly = true)
    public List<CommunityPlayerDTO> listPlayers() {
        List<User> users = userRepository.findByRoleNot(Role.ADMIN);
        if (users.size() > 50) {
            users = users.subList(0, 50);
        }

        // Resolve each player's current rank tier from their leaderboard entries.
        // Consistent with PlayerService.getProfile(): the first entry's tier is used,
        // defaulting to BRONZE when a player has no ranked entries.
        Map<Long, String> tierByUser = leaderboardRepository.findAll().stream()
                .collect(Collectors.toMap(
                        e -> e.getUser().getId(),
                        e -> e.getCurrentRankTier() == null ? "BRONZE" : e.getCurrentRankTier().name(),
                        (first, second) -> first
                ));

        return users.stream()
                .map(u -> toDTO(u, tierByUser))
                .toList();
    }

    private CommunityPlayerDTO toDTO(User u, Map<Long, String> tierByUser) {
        String name = (u.getDisplayName() != null && !u.getDisplayName().trim().isEmpty())
                ? u.getDisplayName()
                : u.getUsername();
        // Initial-based avatar, consistent with LeaderboardResponse.
        String avatar = String.valueOf(name.charAt(0)).toUpperCase();
        String tier = tierByUser.getOrDefault(u.getId(), "BRONZE");
        return new CommunityPlayerDTO(u.getId(), u.getUsername(), name, avatar, u.getPlayerId(), tier);
    }
}