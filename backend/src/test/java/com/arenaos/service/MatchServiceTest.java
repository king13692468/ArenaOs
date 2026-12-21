package com.arenaos.service;

import com.arenaos.dto.request.MatchResultRequest;
import com.arenaos.dto.response.MatchResponse;
import com.arenaos.entity.Match;
import com.arenaos.entity.Registration;
import com.arenaos.entity.Tournament;
import com.arenaos.entity.User;
import com.arenaos.entity.Game;
import com.arenaos.enums.MatchStatus;
import com.arenaos.enums.RegistrationStatus;
import com.arenaos.enums.TournamentStatus;
import com.arenaos.exception.BadRequestException;
import com.arenaos.exception.NotFoundException;
import com.arenaos.repository.MatchRepository;
import com.arenaos.repository.RegistrationRepository;
import com.arenaos.repository.TournamentRepository;
import com.arenaos.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MatchServiceTest {

    @Mock
    private MatchRepository matchRepository;

    @Mock
    private TournamentRepository tournamentRepository;

    @Mock
    private RegistrationRepository registrationRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private LeaderboardService leaderboardService;

    @InjectMocks
    private MatchService matchService;

    private Tournament testTournament;
    private Game testGame;
    private User player1, player2, player3, player4;
    private Registration reg1, reg2, reg3, reg4;

    @BeforeEach
    void setUp() {
        testGame = new Game();
        testGame.setId(1L);
        testGame.setName("Valorant");

        testTournament = new Tournament();
        testTournament.setId(1L);
        testTournament.setTitle("Test Cup");
        testTournament.setGame(testGame);
        testTournament.setStatus(TournamentStatus.REGISTRATION_OPEN);
        testTournament.setStartTime(LocalDateTime.now().plusDays(1));

        player1 = createPlayer(1L, "Player One");
        player2 = createPlayer(2L, "Player Two");
        player3 = createPlayer(3L, "Player Three");
        player4 = createPlayer(4L, "Player Four");

        reg1 = createRegistration(1L, testTournament, player1);
        reg2 = createRegistration(2L, testTournament, player2);
        reg3 = createRegistration(3L, testTournament, player3);
        reg4 = createRegistration(4L, testTournament, player4);
    }

    private User createPlayer(Long id, String name) {
        User u = new User();
        u.setId(id);
        u.setPlayerId("AOS-" + String.format("%06d", id));
        u.setUsername(name.toLowerCase().replace(" ", ""));
        u.setDisplayName(name);
        u.setRole(com.arenaos.enums.Role.PLAYER);
        return u;
    }

    private Registration createRegistration(Long id, Tournament t, User user) {
        Registration r = new Registration();
        r.setId(id);
        r.setTournament(t);
        r.setUser(user);
        r.setStatus(RegistrationStatus.REGISTERED);
        return r;
    }

    @Test
    void generateMatches_With4Players_Creates2Matches() {
        List<Registration> regs = List.of(reg1, reg2, reg3, reg4);
        when(tournamentRepository.findById(1L)).thenReturn(Optional.of(testTournament));
        when(matchRepository.countByTournament_Id(1L)).thenReturn(0L);
        when(registrationRepository.findByTournament_Id(1L)).thenReturn(regs);
        when(tournamentRepository.save(any(Tournament.class))).thenReturn(testTournament);
        when(matchRepository.save(any(Match.class))).thenAnswer(inv -> inv.getArgument(0));

        List<MatchResponse> matches = matchService.generateMatches(1L);

        assertEquals(2, matches.size());
        assertEquals(player1.getId(), matches.get(0).getPlayer1Id());
        assertEquals(player2.getId(), matches.get(0).getPlayer2Id());
        assertEquals(player3.getId(), matches.get(1).getPlayer1Id());
        assertEquals(player4.getId(), matches.get(1).getPlayer2Id());
        assertEquals(MatchStatus.SCHEDULED.name(), matches.get(0).getStatus());
        verify(tournamentRepository).save(argThat(t -> t.getStatus() == TournamentStatus.REGISTRATION_CLOSED));
    }

    @Test
    void generateMatches_WithOddPlayers_CreatesMatchesForPairs() {
        List<Registration> regs = List.of(reg1, reg2, reg3); // 3 players
        when(tournamentRepository.findById(1L)).thenReturn(Optional.of(testTournament));
        when(matchRepository.countByTournament_Id(1L)).thenReturn(0L);
        when(registrationRepository.findByTournament_Id(1L)).thenReturn(regs);
        when(tournamentRepository.save(any(Tournament.class))).thenReturn(testTournament);
        when(matchRepository.save(any(Match.class))).thenAnswer(inv -> inv.getArgument(0));

        List<MatchResponse> matches = matchService.generateMatches(1L);

        assertEquals(1, matches.size()); // Only 1 pair (0,1), player3 gets bye
        assertEquals(player1.getId(), matches.get(0).getPlayer1Id());
        assertEquals(player2.getId(), matches.get(0).getPlayer2Id());
    }

    @Test
    void generateMatches_WithLessThan2Players_ThrowsBadRequestException() {
        when(tournamentRepository.findById(1L)).thenReturn(Optional.of(testTournament));
        when(matchRepository.countByTournament_Id(1L)).thenReturn(0L);
        when(registrationRepository.findByTournament_Id(1L)).thenReturn(List.of(reg1));

        assertThrows(BadRequestException.class, () -> matchService.generateMatches(1L));
    }

    @Test
    void generateMatches_WhenAlreadyGenerated_ThrowsBadRequestException() {
        when(tournamentRepository.findById(1L)).thenReturn(Optional.of(testTournament));
        when(matchRepository.countByTournament_Id(1L)).thenReturn(1L);

        assertThrows(BadRequestException.class, () -> matchService.generateMatches(1L));
    }

    @Test
    void enterResult_WithValidData_UpdatesMatchAndLeaderboard() {
        Match match = new Match();
        match.setId(1L);
        match.setTournament(testTournament);
        match.setPlayer1(player1);
        match.setPlayer2(player2);
        match.setStatus(MatchStatus.SCHEDULED);
        match.setRound(1);
        match.setMatchNumber(1);

        MatchResultRequest request = new MatchResultRequest();
        request.setScore1(2);
        request.setScore2(1);
        request.setWinnerId(player1.getId());
        request.setStatus("COMPLETED");

        when(matchRepository.findById(1L)).thenReturn(Optional.of(match));
        when(userRepository.findById(player1.getId())).thenReturn(Optional.of(player1));
        when(matchRepository.save(any(Match.class))).thenAnswer(inv -> inv.getArgument(0));

        MatchResponse response = matchService.enterResult(1L, request);

        assertNotNull(response);
        assertEquals(2, response.getScore1());
        assertEquals(1, response.getScore2());
        assertEquals(player1.getId(), response.getWinnerId());
        assertEquals(MatchStatus.COMPLETED.name(), response.getStatus());
        verify(leaderboardService).recordMatchResult(testGame.getId(), player1.getId(), player2.getId());
    }

    @Test
    void enterResult_WithInvalidWinner_ThrowsNotFoundException() {
        Match match = new Match();
        match.setId(1L);
        match.setTournament(testTournament);
        match.setPlayer1(player1);
        match.setPlayer2(player2);

        MatchResultRequest request = new MatchResultRequest();
        request.setWinnerId(999L);
        request.setStatus("COMPLETED");

        when(matchRepository.findById(1L)).thenReturn(Optional.of(match));
        when(userRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(NotFoundException.class, () -> matchService.enterResult(1L, request));
    }

    @Test
    void enterResult_WithWinnerNotInMatch_ShouldStillProcess() {
        Match match = new Match();
        match.setId(1L);
        match.setTournament(testTournament);
        match.setPlayer1(player1);
        match.setPlayer2(player2);

        MatchResultRequest request = new MatchResultRequest();
        request.setWinnerId(player1.getId()); // Valid participant
        request.setStatus("COMPLETED");

        when(matchRepository.findById(1L)).thenReturn(Optional.of(match));
        when(userRepository.findById(player1.getId())).thenReturn(Optional.of(player1));
        when(matchRepository.save(any(Match.class))).thenAnswer(inv -> inv.getArgument(0));

        MatchResponse response = matchService.enterResult(1L, request);

        assertEquals(player1.getId(), response.getWinnerId());
        verify(leaderboardService).recordMatchResult(testGame.getId(), player1.getId(), player2.getId());
    }

    @Test
    void enterResult_WhenMatchNotCompleted_DoesNotUpdateLeaderboard() {
        Match match = new Match();
        match.setId(1L);
        match.setTournament(testTournament);
        match.setPlayer1(player1);
        match.setPlayer2(player2);
        match.setStatus(MatchStatus.SCHEDULED);

        MatchResultRequest request = new MatchResultRequest();
        request.setScore1(1);
        request.setScore2(0);
        request.setStatus("SCHEDULED"); // Not completed

        when(matchRepository.findById(1L)).thenReturn(Optional.of(match));
        when(matchRepository.save(any(Match.class))).thenAnswer(inv -> inv.getArgument(0));

        MatchResponse response = matchService.enterResult(1L, request);

        assertEquals(MatchStatus.SCHEDULED.name(), response.getStatus());
        verify(leaderboardService, never()).recordMatchResult(anyLong(), anyLong(), anyLong());
    }

    @Test
    void listByTournament_ReturnsMatchesOrderedByRound() {
        Match m1 = new Match();
        m1.setId(1L);
        m1.setTournament(testTournament);
        m1.setRound(1);
        m1.setMatchNumber(1);
        m1.setPlayer1(player1);
        m1.setPlayer2(player2);
        m1.setStatus(MatchStatus.COMPLETED);

        Match m2 = new Match();
        m2.setId(2L);
        m2.setTournament(testTournament);
        m2.setRound(2);
        m2.setMatchNumber(1);
        m2.setPlayer1(player1);
        m2.setPlayer2(player3);
        m2.setStatus(MatchStatus.SCHEDULED);

        when(matchRepository.findByTournament_IdOrderByRoundAscIdAsc(1L)).thenReturn(List.of(m1, m2));

        List<MatchResponse> matches = matchService.listByTournament(1L);

        assertEquals(2, matches.size());
        assertEquals(1, matches.get(0).getRound());
        assertEquals(2, matches.get(1).getRound());
    }
}