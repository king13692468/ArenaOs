package com.arenaos.controller;

import com.arenaos.dto.response.PlatformStatsResponse;
import com.arenaos.service.StatsService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/stats")
@RequiredArgsConstructor
public class StatsController {

    private final StatsService statsService;

    @GetMapping
    public PlatformStatsResponse getStats() {
        return statsService.getStats();
    }
}
