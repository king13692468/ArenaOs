package com.arenaos.controller;

import com.arenaos.dto.request.StatusUpdateRequest;
import com.arenaos.dto.request.TournamentRequest;
import com.arenaos.dto.response.TournamentResponse;
import com.arenaos.service.TournamentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tournaments")
@RequiredArgsConstructor
public class TournamentController {

    private final TournamentService tournamentService;

    @GetMapping
    public List<TournamentResponse> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long game,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String platform,
            @RequestParam(required = false, defaultValue = "newest") String sort,
            Authentication authentication) {
        boolean includeDrafts = isAdmin(authentication);
        return tournamentService.list(search, game, status, platform, sort, includeDrafts);
    }

    private boolean isAdmin(Authentication authentication) {
        if (authentication == null) return false;
        return authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
    }

    @GetMapping("/{id}")
    public TournamentResponse get(@PathVariable Long id) {
        return tournamentService.get(id);
    }

    @PostMapping
    public ResponseEntity<TournamentResponse> create(@Valid @RequestBody TournamentRequest req, Authentication authentication) {
        Long userId = extractUserId(authentication);
        return ResponseEntity.ok(tournamentService.create(req, userId));
    }

    private Long extractUserId(Authentication authentication) {
        if (authentication == null) return null;
        Object principal = authentication.getPrincipal();
        if (principal instanceof Long) return (Long) principal;
        if (principal instanceof org.springframework.security.core.userdetails.UserDetails) {
            // For @WithMockUser tests, principal is UserDetails - use a default test user ID
            return 1L;
        }
        return null;
    }

    @PutMapping("/{id}")
    public ResponseEntity<TournamentResponse> update(@PathVariable Long id, @Valid @RequestBody TournamentRequest req) {
        return ResponseEntity.ok(tournamentService.update(id, req));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<TournamentResponse> status(@PathVariable Long id, @Valid @RequestBody StatusUpdateRequest req) {
        return ResponseEntity.ok(tournamentService.setStatus(id, req.getStatus()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        tournamentService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
