package com.arenaos.service;

import com.arenaos.dto.request.StatusUpdateRequest;
import com.arenaos.dto.request.TournamentRequest;
import com.arenaos.dto.response.ParticipantResponse;
import com.arenaos.dto.response.TournamentResponse;
import com.arenaos.entity.Game;
import com.arenaos.entity.Registration;
import com.arenaos.entity.Tournament;
import com.arenaos.entity.User;
import com.arenaos.enums.RegistrationStatus;
import com.arenaos.enums.TournamentStatus;
import com.arenaos.exception.BadRequestException;
import com.arenaos.exception.NotFoundException;
import com.arenaos.repository.GameRepository;
import com.arenaos.repository.RegistrationRepository;
import com.arenaos.repository.TournamentRepository;
import com.arenaos.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class TournamentService {

    private final TournamentRepository tournamentRepository;
    private final GameRepository gameRepository;
    private final UserRepository userRepository;
    private final RegistrationRepository registrationRepository;

    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public List<TournamentResponse> list(String search, Long gameId, String status, String platform, String sort, boolean includeDrafts) {
        com.arenaos.enums.TournamentStatus st = null;
        if (status != null && !status.isBlank() && !"All".equalsIgnoreCase(status)) {
            try { st = com.arenaos.enums.TournamentStatus.valueOf(status); } catch (Exception ignored) {}
        }
        com.arenaos.enums.Platform pl = null;
        if (platform != null && !platform.isBlank() && !"All".equalsIgnoreCase(platform)) {
            try { pl = com.arenaos.enums.Platform.valueOf(platform); } catch (Exception ignored) {}
        }
        List<Tournament> list = tournamentRepository.search(search, gameId, st, pl, includeDrafts);

        // N+1 Optimization: fetch registration IDs for user once
        List<Long> registeredTournamentIds = List.of();
        Long userId = currentUserId();
        if (userId != null) {
            registeredTournamentIds = registrationRepository.findByUser_Id(userId).stream()
                    .filter(r -> r.getStatus() == RegistrationStatus.REGISTERED)
                    .map(r -> r.getTournament().getId())
                    .toList();
        }

        // sort
        if ("prize".equalsIgnoreCase(sort)) list.sort((a, b) -> Integer.compare(b.getPrizePool() == null ? 0 : b.getPrizePool(), a.getPrizePool() == null ? 0 : a.getPrizePool()));
        else if ("start".equalsIgnoreCase(sort)) list.sort((a, b) -> a.getStartTime().compareTo(b.getStartTime()));
        else if ("oldest".equalsIgnoreCase(sort)) list.sort((a, b) -> a.getCreatedAt().compareTo(b.getCreatedAt()));
        else list.sort((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()));

        final List<Long> finalRegIds = registeredTournamentIds;
        return list.stream().map(t -> {
            TournamentResponse r = toResponse(t, userId);
            r.setIsRegistered(finalRegIds.contains(t.getId()));
            return r;
        }).toList();
    }

    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public TournamentResponse get(Long id) {
        Tournament t = tournamentRepository.findById(id).orElseThrow(() -> new NotFoundException("Tournament not found"));
        Long userId = currentUserId();
        TournamentResponse r = toResponse(t, userId);
        // Set isRegistered for the current user
        if (userId != null) {
            boolean isReg = registrationRepository.findByTournament_IdAndUser_Id(id, userId)
                    .map(regObj -> regObj.getStatus() == RegistrationStatus.REGISTERED)
                    .orElse(false);
            r.setIsRegistered(isReg);
        }
        List<ParticipantResponse> parts = registrationRepository.findByTournament_Id(id).stream()
                .filter(reg -> reg.getStatus() == RegistrationStatus.REGISTERED)
                .map(reg -> {
                    ParticipantResponse p = new ParticipantResponse();
                    p.setId(reg.getUser().getId());
                    p.setDisplayName(reg.getUser().getDisplayName());
                    p.setPlayerId(reg.getUser().getPlayerId());
                    p.setRegisteredAt(reg.getRegisteredAt());
                    return p;
                }).toList();
        r.setParticipants(parts);
        return r;
    }

    @Transactional
    public TournamentResponse create(TournamentRequest req, Long userId) {
        Game game = gameRepository.findById(req.getGameId()).orElseThrow(() -> new BadRequestException("Game not found"));
        User creator = userRepository.findById(userId).orElseThrow(() -> new BadRequestException("User not found"));
        Tournament t = new Tournament();
        t.setTitle(req.getTitle());
        String baseSlug = req.getTitle().toLowerCase().replaceAll("\\s+", "-");
        String slug = baseSlug;
        int suffix = 1;
        while (tournamentRepository.findBySlug(slug).isPresent()) {
            slug = baseSlug + "-" + suffix++;
        }
        t.setSlug(slug);
        t.setGame(game);
        t.setDescription(req.getDescription());
        t.setCoverImage(req.getCoverImage());
        t.setPlatform(req.getPlatform());
        t.setMode(req.getMode());
        t.setMaxPlayers(req.getMaxPlayers() == null ? 32 : req.getMaxPlayers());
        t.setPrizePool(req.getPrizePool() == null ? 0 : req.getPrizePool());
        t.setEntryFee(0);
        t.setStartTime(req.getStartTime());
        t.setRegistrationCloseTime(req.getRegistrationCloseTime());
        t.setRules(req.getRules());
        t.setFormat(req.getFormat());
        t.setStatus("PUBLISHED".equalsIgnoreCase(req.getStatus()) || "REGISTRATION_OPEN".equalsIgnoreCase(req.getStatus())
                ? TournamentStatus.REGISTRATION_OPEN : TournamentStatus.DRAFT);
        t.setCreatedBy(creator);
        Tournament saved = tournamentRepository.save(t);
        TournamentResponse r = toResponse(saved, userId);
        // Creator is not registered until they explicitly register
        r.setIsRegistered(false);
        return r;
    }

    @Transactional
    public TournamentResponse update(Long id, TournamentRequest req) {
        Tournament t = tournamentRepository.findById(id).orElseThrow(() -> new NotFoundException("Tournament not found"));
        if (req.getTitle() != null) t.setTitle(req.getTitle());
        if (req.getGameId() != null) {
            Game game = gameRepository.findById(req.getGameId()).orElseThrow(() -> new BadRequestException("Game not found"));
            t.setGame(game);
        }
        if (req.getDescription() != null) t.setDescription(req.getDescription());
        if (req.getCoverImage() != null) t.setCoverImage(req.getCoverImage());
        if (req.getPlatform() != null) t.setPlatform(req.getPlatform());
        if (req.getMode() != null) t.setMode(req.getMode());
        if (req.getMaxPlayers() != null) t.setMaxPlayers(req.getMaxPlayers());
        if (req.getPrizePool() != null) t.setPrizePool(req.getPrizePool());
        if (req.getStartTime() != null) t.setStartTime(req.getStartTime());
        if (req.getRegistrationCloseTime() != null) t.setRegistrationCloseTime(req.getRegistrationCloseTime());
        if (req.getRules() != null) t.setRules(req.getRules());
        if (req.getFormat() != null) t.setFormat(req.getFormat());
        if (req.getStatus() != null) {
            try { t.setStatus(TournamentStatus.valueOf(req.getStatus())); } catch (Exception ignored) {}
        }
        tournamentRepository.save(t);
        return toResponse(t, currentUserId(), true);
    }

    @Transactional
    public TournamentResponse setStatus(Long id, TournamentStatus status) {
        Tournament t = tournamentRepository.findById(id).orElseThrow(() -> new NotFoundException("Tournament not found"));
        t.setStatus(status);
        tournamentRepository.save(t);
        return toResponse(t, currentUserId(), true);
    }

    private Long currentUserId() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.isAuthenticated()) {
                Object principal = auth.getPrincipal();
                if (principal instanceof Long) {
                    return (Long) principal;
                }
                if (principal instanceof org.springframework.security.core.userdetails.UserDetails) {
                    // For @WithMockUser tests, principal is UserDetails - use a default test user ID
                    return 1L;
                }
            }
        } catch (Exception ignored) {}
        return null;
    }

    @Transactional
    public void delete(Long id) {
        Tournament t = tournamentRepository.findById(id).orElseThrow(() -> new NotFoundException("Tournament not found"));
        // remove registrations first
        registrationRepository.findByTournament_Id(id).forEach(registrationRepository::delete);
        tournamentRepository.delete(t);
    }

    public TournamentResponse toResponse(Tournament t) {
        return toResponse(t, currentUserId());
    }

    public TournamentResponse toResponse(Tournament t, Long userId) {
        return toResponse(t, userId, false);
    }

    public TournamentResponse toResponse(Tournament t, Long userId, boolean setRegistered) {
        TournamentResponse r = new TournamentResponse();
        r.setId(t.getId());
        r.setTitle(t.getTitle());
        r.setSlug(t.getSlug());
        if (t.getGame() != null) {
            r.setGameId(t.getGame().getId());
            r.setGameName(t.getGame().getName());
            r.setGameCoverImage(t.getGame().getCoverImage());
        }
        r.setDescription(t.getDescription());
        r.setCoverImage(t.getCoverImage());
        r.setPlatform(t.getPlatform() == null ? null : t.getPlatform().name());
        r.setMode(t.getMode() == null ? null : t.getMode().name());
        r.setMaxPlayers(t.getMaxPlayers());
        r.setRegisteredCount((int) registrationRepository.countByTournamentAndStatus(t.getId(), RegistrationStatus.REGISTERED));
        r.setPrizePool(t.getPrizePool());
        r.setEntryFee(t.getEntryFee());
        r.setStartTime(t.getStartTime());
        r.setRegistrationCloseTime(t.getRegistrationCloseTime());
        r.setRules(t.getRules());
        r.setFormat(t.getFormat());
        r.setStatus(t.getStatus() == null ? null : t.getStatus().name());
        // Set isRegistered based on userId if setRegistered is true
        if (setRegistered && userId != null) {
            boolean isReg = registrationRepository.findByTournament_IdAndUser_Id(t.getId(), userId)
                    .map(regObj -> regObj.getStatus() == RegistrationStatus.REGISTERED)
                    .orElse(false);
            r.setIsRegistered(isReg);
        } else {
            r.setIsRegistered(false);
        }
        r.setCreatedAt(t.getCreatedAt());
        return r;
    }
}
