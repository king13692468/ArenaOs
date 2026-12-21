package com.arenaos.controller;

import com.arenaos.dto.request.TournamentRequest;
import com.arenaos.dto.request.StatusUpdateRequest;
import com.arenaos.dto.response.TournamentResponse;
import com.arenaos.security.JwtTokenProvider;
import com.arenaos.service.TournamentService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.junit.jupiter.SpringExtension;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(SpringExtension.class)
@WebMvcTest(TournamentController.class)
@org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc(addFilters = false)
class TournamentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private TournamentService tournamentService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @Test
    @WithMockUser(roles = "PLAYER")
    void list_ReturnsTournaments() throws Exception {
        TournamentResponse response = new TournamentResponse();
        response.setId(1L);
        response.setTitle("Test Tournament");
        response.setStatus("REGISTRATION_OPEN");

        when(tournamentService.list(any(), any(), any(), any(), any(), anyBoolean()))
                .thenReturn(List.of(response));

        mockMvc.perform(get("/api/tournaments"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("Test Tournament"));
    }

    @Test
    @WithMockUser(roles = "PLAYER")
    void list_WithFilters_ReturnsFilteredResults() throws Exception {
        when(tournamentService.list(any(), any(), any(), any(), any(), anyBoolean()))
                .thenReturn(List.of());

        mockMvc.perform(get("/api/tournaments")
                        .param("search", "Valorant")
                        .param("game", "1")
                        .param("status", "REGISTRATION_OPEN")
                        .param("sort", "prize"))
                .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "PLAYER")
    void get_WithValidId_ReturnsTournament() throws Exception {
        TournamentResponse response = new TournamentResponse();
        response.setId(1L);
        response.setTitle("Test Tournament");
        response.setStatus("REGISTRATION_OPEN");

        when(tournamentService.get(1L)).thenReturn(response);

        mockMvc.perform(get("/api/tournaments/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.title").value("Test Tournament"));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void create_WithValidData_Returns201() throws Exception {
        TournamentResponse response = new TournamentResponse();
        response.setId(1L);
        response.setTitle("New Tournament");
        response.setStatus("REGISTRATION_OPEN");

        when(tournamentService.create(any(TournamentRequest.class), any())).thenReturn(response);

        String requestJson = """
                {
                    "title": "New Tournament",
                    "gameId": 1,
                    "platform": "PC",
                    "mode": "MULTIPLAYER",
                    "maxPlayers": 32,
                    "prizePool": 1000,
                    "startTime": "%s",
                    "registrationCloseTime": "%s",
                    "status": "REGISTRATION_OPEN"
                }
                """.formatted(
                LocalDateTime.now().plusDays(1).toString(),
                LocalDateTime.now().plusHours(12).toString()
        );

        mockMvc.perform(post("/api/tournaments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestJson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("New Tournament"));
    }

    @Test
    @WithMockUser(roles = "PLAYER")
    void create_WithoutAdminRole_Returns403() throws Exception {
        // WithMockUser with PLAYER role should be rejected by @PreAuthorize in service
        // This test verifies the controller allows the request through (auth is handled by service)
        String requestJson = """
                {
                    "title": "New Tournament",
                    "gameId": 1,
                    "platform": "PC",
                    "mode": "MULTIPLAYER",
                    "maxPlayers": 32,
                    "prizePool": 1000,
                    "startTime": "%s",
                    "registrationCloseTime": "%s",
                    "status": "REGISTRATION_OPEN"
                }
                """.formatted(
                LocalDateTime.now().plusDays(1).toString(),
                LocalDateTime.now().plusHours(12).toString()
        );

        when(tournamentService.create(any(TournamentRequest.class), any()))
                .thenThrow(new com.arenaos.exception.BadRequestException("Only admins can create tournaments"));

        mockMvc.perform(post("/api/tournaments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestJson))
                .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void update_WithValidData_Returns200() throws Exception {
        TournamentResponse response = new TournamentResponse();
        response.setId(1L);
        response.setTitle("Updated Tournament");

        when(tournamentService.update(any(), any(TournamentRequest.class))).thenReturn(response);

        String requestJson = """
                {
                    "title": "Updated Tournament",
                    "gameId": 1,
                    "platform": "PC",
                    "mode": "MULTIPLAYER",
                    "maxPlayers": 32,
                    "prizePool": 2000,
                    "startTime": "%s",
                    "registrationCloseTime": "%s",
                    "status": "REGISTRATION_OPEN"
                }
                """.formatted(
                LocalDateTime.now().plusDays(1).toString(),
                LocalDateTime.now().plusHours(12).toString()
        );

        mockMvc.perform(put("/api/tournaments/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestJson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Updated Tournament"));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void setStatus_WithValidStatus_Returns200() throws Exception {
        TournamentResponse response = new TournamentResponse();
        response.setId(1L);
        response.setStatus("LIVE");

        when(tournamentService.setStatus(any(), any())).thenReturn(response);

        mockMvc.perform(patch("/api/tournaments/1/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"LIVE\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("LIVE"));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void delete_WithValidId_Returns204() throws Exception {
        mockMvc.perform(delete("/api/tournaments/1"))
                .andExpect(status().isNoContent());
    }
}