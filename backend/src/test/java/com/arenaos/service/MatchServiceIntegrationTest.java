package com.arenaos.service;

import com.arenaos.dto.request.MatchResultRequest;
import com.arenaos.dto.response.MatchResponse;
import com.arenaos.entity.*;
import com.arenaos.enums.*;
import com.arenaos.repository.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.beans.factory.annotation.Autowired;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class MatchServiceIntegrationTest {

    @Autowired private MatchService matchService;
@Autowired private UserRepository userRepository;
    @Autowired private GameRepository gameRepository;
    @Autowired private TournamentRepository tournamentRepository;
    @Autowired private RegistrationRepository registrationRepository;
    @Autowired private MatchRepository matchRepository;
    @Autowired private LeaderboardRepository leaderboardRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @Test
    void whenMatchCompleted_winnerPointsIncrease() {
        // Seed game
        Game game = new Game();
        game.setName("Valorant");
        game.setCategory("FPS");
        game.setIsPopular(true);
        game = gameRepository.save(game);

        // Seed admin
        User admin = new User();
        admin.setPlayerId("AOS-900001");
        admin.setUsername("testadmin");
        admin.setDisplayName("Test Admin");
        admin.setEmail("testadmin@test.com");
        admin.setPasswordHash(passwordEncoder.encode("admin123"));
        admin.setRole(Role.ADMIN);
        admin = userRepository.save(admin);

        // Seed two players
        User p1 = new User();
        p1.setPlayerId("AOS-900002");
        p1.setUsername("testplayer1");
        p1.setDisplayName("Player One");
        p1.setEmail("testp1@test.com");
        p1.setPasswordHash(passwordEncoder.encode("password123"));
        p1.setRole(Role.PLAYER);
        p1 = userRepository.save(p1);

        User p2 = new User();
        p2.setPlayerId("AOS-900003");
        p2.setUsername("testplayer2");
        p2.setDisplayName("Test Player Two");
        p2.setEmail("testp2@test.com");
        p2.setPasswordHash(passwordEncoder.encode("password123"));
        p2.setRole(Role.PLAYER);
        p2 = userRepository.save(p2);

        // Seed tournament
        Tournament t = new Tournament();
        t.setTitle("Test Cup");
        t.setSlug("test-cup-" + System.currentTimeMillis());
        t.setGame(game);
        t.setPlatform(Platform.PC);
        t.setMode(Mode.MULTIPLAYER);
        t.setMaxPlayers(4);
        t.setPrizePool(1000);
        t.setEntryFee(0);
        t.setStartTime(LocalDateTime.now().plusDays(1));
        t.setRegistrationCloseTime(LocalDateTime.now().plusHours(12));
        t.setStatus(TournamentStatus.REGISTRATION_OPEN);
        t.setCreatedBy(admin);
        t = tournamentRepository.save(t);

        // Register players
        Registration r1 = new Registration();
        r1.setTournament(t);
        r1.setUser(p1);
        r1.setStatus(RegistrationStatus.REGISTERED);
        registrationRepository.save(r1);

        Registration r2 = new Registration();
        r2.setTournament(t);
        r2.setUser(p2);
        r2.setStatus(RegistrationStatus.REGISTERED);
        registrationRepository.save(r2);

        // Generate matches
        List<MatchResponse> matches = matchService.generateMatches(t.getId());
        assertFalse(matches.isEmpty());
        Long matchId = matches.get(0).getId();

        // Enter result: player1 wins
        MatchResultRequest req = new MatchResultRequest();
        req.setScore1(2);
        req.setScore2(1);
        req.setWinnerId(p1.getId());
        req.setStatus("COMPLETED");
        matchService.enterResult(matchId, req);

        // Assert leaderboard
        LeaderboardEntry wEntry = leaderboardRepository.findByUser_IdAndGame_Id(p1.getId(), game.getId()).orElse(null);
        LeaderboardEntry lEntry = leaderboardRepository.findByUser_IdAndGame_Id(p2.getId(), game.getId()).orElse(null);

        assertNotNull(wEntry, "Winner leaderboard entry should exist");
        assertNotNull(lEntry, "Loser leaderboard entry should exist");
        assertTrue(wEntry.getTotalPoints() > 0, "Winner points should increase");
        assertTrue(wEntry.getTotalPoints() > lEntry.getTotalPoints(), "Winner should have more points than loser");
        assertEquals(1, wEntry.getTournamentsWon());
    }
}
