package com.arenaos.controller;

import com.arenaos.dto.request.MatchResultRequest;
import com.arenaos.dto.response.MatchResponse;
import com.arenaos.service.MatchService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class MatchController {

    private final MatchService matchService;

    @PostMapping("/api/tournaments/{id}/matches")
    public ResponseEntity<List<MatchResponse>> generate(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(matchService.generateMatches(id));
    }

    @GetMapping("/api/tournaments/{id}/matches")
    public List<MatchResponse> list(@PathVariable Long id) {
        return matchService.listByTournament(id);
    }

    @PatchMapping("/api/matches/{id}/result")
    public ResponseEntity<MatchResponse> result(@PathVariable Long id, @Valid @RequestBody MatchResultRequest req) {
        return ResponseEntity.ok(matchService.enterResult(id, req));
    }
}
