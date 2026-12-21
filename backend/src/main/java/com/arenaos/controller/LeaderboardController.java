package com.arenaos.controller;

import com.arenaos.dto.response.LeaderboardResponse;
import com.arenaos.service.LeaderboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/leaderboard")
@RequiredArgsConstructor
public class LeaderboardController {

    private final LeaderboardService leaderboardService;

    @GetMapping
    public List<LeaderboardResponse> get(@RequestParam(required = false) Long gameId) {
        return leaderboardService.getLeaderboard(gameId);
    }
}
