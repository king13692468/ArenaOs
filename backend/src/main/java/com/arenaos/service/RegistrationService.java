package com.arenaos.service;

import com.arenaos.dto.response.MyTournamentResponse;
import com.arenaos.entity.Registration;
import com.arenaos.entity.Tournament;
import com.arenaos.entity.User;
import com.arenaos.enums.RegistrationStatus;
import com.arenaos.enums.TournamentStatus;
import com.arenaos.exception.BadRequestException;
import com.arenaos.exception.NotFoundException;
import com.arenaos.repository.RegistrationRepository;
import com.arenaos.repository.TournamentRepository;
import com.arenaos.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class RegistrationService {

    private final RegistrationRepository registrationRepository;
    private final TournamentRepository tournamentRepository;
    private final UserRepository userRepository;

    @Transactional
    public void register(Long tournamentId, Long userId) {
        Tournament t = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new NotFoundException("Tournament not found"));
        if (t.getStatus() == TournamentStatus.LIVE || t.getStatus() == TournamentStatus.COMPLETED || t.getStatus() == TournamentStatus.REGISTRATION_CLOSED) {
            throw new BadRequestException("Registration is closed because the tournament has already started.");
        }
        if (t.getStatus() != TournamentStatus.REGISTRATION_OPEN) {
            throw new BadRequestException("Registration is closed");
        }
        long taken = registrationRepository.countByTournamentAndStatus(tournamentId, RegistrationStatus.REGISTERED);
        if (taken >= (t.getMaxPlayers() == null ? 0 : t.getMaxPlayers())) {
            throw new BadRequestException("This tournament is full");
        }
        Registration existing = registrationRepository.findByTournament_IdAndUser_Id(tournamentId, userId).orElse(null);
        if (existing != null && existing.getStatus() == RegistrationStatus.REGISTERED) {
            throw new BadRequestException("You are already registered for this tournament.");
        }
        User user = userRepository.findById(userId).orElseThrow(() -> new NotFoundException("User not found"));
        if (existing != null) {
            existing.setStatus(RegistrationStatus.REGISTERED);
            try { registrationRepository.save(existing); } catch (DataIntegrityViolationException e) { throw new BadRequestException("Already registered"); }
        } else {
            Registration reg = new Registration();
            reg.setTournament(t);
            reg.setUser(user);
            reg.setStatus(RegistrationStatus.REGISTERED);
            try { registrationRepository.save(reg); } catch (DataIntegrityViolationException e) { throw new BadRequestException("Already registered"); }
        }
    }

    @Transactional
    public void withdraw(Long tournamentId, Long userId) {
        Registration reg = registrationRepository.findByTournament_IdAndUser_Id(tournamentId, userId)
                .orElseThrow(() -> new BadRequestException("Not registered"));
        if (reg.getStatus() != RegistrationStatus.REGISTERED) {
            throw new BadRequestException("Not registered");
        }
        reg.setStatus(RegistrationStatus.WITHDRAWN);
        registrationRepository.save(reg);
    }

    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public List<MyTournamentResponse> myTournaments(Long userId) {
        return registrationRepository.findByUser_Id(userId).stream()
                .filter(r -> r.getStatus() == RegistrationStatus.REGISTERED)
                .map(r -> {
                    MyTournamentResponse m = new MyTournamentResponse();
                    m.setId(r.getTournament().getId());
                    m.setTitle(r.getTournament().getTitle());
                    m.setCoverImage(r.getTournament().getCoverImage());
                    m.setPlatform(r.getTournament().getPlatform() == null ? null : r.getTournament().getPlatform().name());
                    m.setStatus(r.getTournament().getStatus() == null ? null : r.getTournament().getStatus().name());
                    m.setPrizePool(r.getTournament().getPrizePool());
                    m.setStartTime(r.getTournament().getStartTime());
                    m.setRegisteredAt(r.getRegisteredAt());
                    return m;
                }).toList();
    }
}
