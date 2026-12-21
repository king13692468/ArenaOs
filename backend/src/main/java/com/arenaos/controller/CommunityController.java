package com.arenaos.controller;

import com.arenaos.dto.CommunityPlayerDTO;
import com.arenaos.service.CommunityService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/community")
@RequiredArgsConstructor
public class CommunityController {

    private final CommunityService communityService;

    @GetMapping("/players")
    public List<CommunityPlayerDTO> listPlayers() {
        return communityService.listPlayers();
    }
}