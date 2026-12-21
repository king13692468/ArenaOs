package com.arenaos.controller;

import com.arenaos.dto.response.PlayerProfileResponse;
import com.arenaos.service.PlayerService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/players")
@RequiredArgsConstructor
public class PlayerController {

    private final PlayerService playerService;

    @GetMapping("/{username}")
    public PlayerProfileResponse get(@PathVariable String username) {
        return playerService.getProfile(username);
    }
}
