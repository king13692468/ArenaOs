package com.arenaos.controller;

import com.arenaos.dto.response.MyTournamentResponse;
import com.arenaos.service.RegistrationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class RegistrationController {

    private final RegistrationService registrationService;

    @PostMapping("/api/tournaments/{id}/register")
    public ResponseEntity<Void> register(@PathVariable Long id, Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        registrationService.register(id, userId);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/api/tournaments/{id}/register")
    public ResponseEntity<Void> withdraw(@PathVariable Long id, Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        registrationService.withdraw(id, userId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/me/tournaments")
    public List<MyTournamentResponse> myTournaments(Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        return registrationService.myTournaments(userId);
    }
}
