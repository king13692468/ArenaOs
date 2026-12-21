package com.arenaos.service;

import com.arenaos.dto.request.TournamentRequest;
import com.arenaos.dto.request.StatusUpdateRequest;
import com.arenaos.dto.response.TournamentResponse;
import com.arenaos.entity.Game;
import com.arenaos.entity.Tournament;
import com.arenaos.entity.User;
import com.arenaos.entity.Registration;
import com.arenaos.enums.Platform;
import com.arenaos.enums.Mode;
import com.arenaos.enums.TournamentStatus;
import com.arenaos.enums.RegistrationStatus;
import com.arenaos.exception.BadRequestException;
import com.arenaos.exception.NotFoundException;
import com.arenaos.repository.GameRepository;
import com.arenaos.repository.TournamentRepository;
import com.arenaos.repository.UserRepository;
import com.arenaos.repository.RegistrationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import org.mockito.Mockito;

@ExtendWith(MockitoExtension.class)
class TournamentServiceTest {

    @Mock
    private TournamentRepository tournamentRepository;

    @Mock
    private GameRepository gameRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private RegistrationRepository registrationRepository;

    @InjectMocks
    private TournamentService tournamentService;

    private Game testGame;
    private User testUser;
    private Tournament testTournament;
    private TournamentRequest createRequest;

    @BeforeEach
    void setUp() {
        testGame = new Game();
        testGame.setId(1L);
        testGame.setName("Valorant");
        testGame.setCategory("FPS");
        testGame.setIsPopular(true);

        testUser = new User();
        testUser.setId(1L);
        testUser.setPlayerId("AOS-000001");
        testUser.setUsername("testuser");
        testUser.setRole(com.arenaos.enums.Role.PLAYER);

        testTournament = new Tournament();
        testTournament.setId(1L);
        testTournament.setTitle("Test Tournament");
        testTournament.setSlug("test-tournament");
        testTournament.setGame(testGame);
        testTournament.setPlatform(Platform.PC);
        testTournament.setMode(Mode.MULTIPLAYER);
        testTournament.setMaxPlayers(32);
        testTournament.setPrizePool(1000);
        testTournament.setEntryFee(0);
        testTournament.setStartTime(LocalDateTime.now().plusDays(1));
        testTournament.setRegistrationCloseTime(LocalDateTime.now().plusHours(12));
        testTournament.setStatus(TournamentStatus.REGISTRATION_OPEN);
        testTournament.setCreatedBy(testUser);

        createRequest = new TournamentRequest();
        createRequest.setTitle("Test Tournament");
        createRequest.setGameId(1L);
        createRequest.setPlatform(Platform.PC);
        createRequest.setMode(Mode.MULTIPLAYER);
        createRequest.setMaxPlayers(32);
        createRequest.setPrizePool(1000);
        createRequest.setStartTime(LocalDateTime.now().plusDays(1));
        createRequest.setRegistrationCloseTime(LocalDateTime.now().plusHours(12));
        createRequest.setStatus("REGISTRATION_OPEN");
    }

    @Test
    void create_WithValidData_ReturnsTournamentResponse() {
        when(gameRepository.findById(1L)).thenReturn(Optional.of(testGame));
        when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));
        when(tournamentRepository.save(any(Tournament.class))).thenReturn(testTournament);

        TournamentResponse response = tournamentService.create(createRequest, 1L);

        assertNotNull(response);
        assertEquals("Test Tournament", response.getTitle());
        assertEquals("test-tournament", response.getSlug());
        assertEquals(TournamentStatus.REGISTRATION_OPEN.name(), response.getStatus());
        verify(tournamentRepository).save(any(Tournament.class));
    }

    @Test
    void create_WithInvalidGameId_ThrowsBadRequestException() {
        Mockito.lenient().when(gameRepository.findById(999L)).thenReturn(Optional.empty());

        createRequest.setGameId(999L);
        assertThrows(BadRequestException.class, () -> tournamentService.create(createRequest, 1L));
    }

    @Test
    void create_WithInvalidUserId_ThrowsBadRequestException() {
        Mockito.lenient().when(gameRepository.findById(1L)).thenReturn(Optional.of(testGame));
        Mockito.lenient().when(userRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(BadRequestException.class, () -> tournamentService.create(createRequest, 999L));
    }

    @Test
    void create_GeneratesUniqueSlug_WhenDuplicateExists() {
        Mockito.lenient().when(gameRepository.findById(1L)).thenReturn(Optional.of(testGame));
        Mockito.lenient().when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));
        Mockito.lenient().when(tournamentRepository.findBySlug("test-tournament")).thenReturn(Optional.of(testTournament))
                .thenReturn(Optional.empty());
        Mockito.lenient().when(tournamentRepository.save(any(Tournament.class))).thenReturn(testTournament);

        TournamentResponse response = tournamentService.create(createRequest, 1L);

        assertNotNull(response);
        verify(tournamentRepository, times(2)).findBySlug(anyString());
    }

    @Test
    void get_WithValidId_ReturnsTournamentResponse() {
        Mockito.lenient().when(tournamentRepository.findById(1L)).thenReturn(Optional.of(testTournament));
        Mockito.lenient().when(registrationRepository.countByTournamentAndStatus(1L, RegistrationStatus.REGISTERED)).thenReturn(5L);
        Mockito.lenient().when(registrationRepository.findByTournament_Id(1L)).thenReturn(List.of());

        TournamentResponse response = tournamentService.get(1L);

        assertNotNull(response);
        assertEquals(1L, response.getId());
        assertEquals("Test Tournament", response.getTitle());
    }

    @Test
    void get_WithInvalidId_ThrowsNotFoundException() {
        Mockito.lenient().when(tournamentRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(NotFoundException.class, () -> tournamentService.get(999L));
    }

    @Test
    void list_WithFilters_ReturnsFilteredResults() {
        when(tournamentRepository.search(anyString(), anyLong(), any(), any(), anyBoolean()))
                .thenReturn(new java.util.ArrayList<>(List.of(testTournament)));
        when(registrationRepository.countByTournamentAndStatus(anyLong(), any())).thenReturn(5L);

        List<TournamentResponse> results = tournamentService.list(
                "test", 1L, "REGISTRATION_OPEN", "PC", "newest", false);

        assertEquals(1, results.size());
        assertEquals("Test Tournament", results.get(0).getTitle());
    }

    @Test
    void update_WithValidData_UpdatesTournament() {
        Mockito.lenient().when(tournamentRepository.findById(1L)).thenReturn(Optional.of(testTournament));
        Mockito.lenient().when(gameRepository.findById(2L)).thenReturn(Optional.of(testGame));
        Mockito.lenient().when(tournamentRepository.save(any(Tournament.class))).thenReturn(testTournament);

        TournamentRequest updateRequest = new TournamentRequest();
        updateRequest.setTitle("Updated Tournament");
        updateRequest.setGameId(2L);
        updateRequest.setPrizePool(2000);

        TournamentResponse response = tournamentService.update(1L, updateRequest);

        assertNotNull(response);
        assertEquals("Updated Tournament", response.getTitle());
        assertEquals(2000, response.getPrizePool());
    }

    @Test
    void setStatus_WithValidStatus_UpdatesTournament() {
        Mockito.lenient().when(tournamentRepository.findById(1L)).thenReturn(Optional.of(testTournament));
        Mockito.lenient().when(tournamentRepository.save(any(Tournament.class))).thenReturn(testTournament);

        StatusUpdateRequest request = new StatusUpdateRequest();
        request.setStatus(TournamentStatus.LIVE);

        TournamentResponse response = tournamentService.setStatus(1L, TournamentStatus.LIVE);

        assertNotNull(response);
        assertEquals(TournamentStatus.LIVE.name(), response.getStatus());
    }

    @Test
    void delete_WithValidId_DeletesTournamentAndRegistrations() {
        Registration reg1 = new Registration();
        reg1.setId(1L);
        Registration reg2 = new Registration();
        reg2.setId(2L);

        Mockito.lenient().when(tournamentRepository.findById(1L)).thenReturn(Optional.of(testTournament));
        Mockito.lenient().when(registrationRepository.findByTournament_Id(1L)).thenReturn(List.of(reg1, reg2));

        tournamentService.delete(1L);

        verify(registrationRepository).delete(reg1);
        verify(registrationRepository).delete(reg2);
        verify(tournamentRepository).delete(testTournament);
    }
}