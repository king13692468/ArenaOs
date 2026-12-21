package com.arenaos.service;

import com.arenaos.dto.request.MatchResultRequest;
import com.arenaos.dto.response.MatchResponse;
import com.arenaos.entity.Match;
import com.arenaos.entity.Registration;
import com.arenaos.entity.Tournament;
import com.arenaos.entity.User;
import com.arenaos.enums.MatchStatus;
import com.arenaos.enums.RegistrationStatus;
import com.arenaos.exception.BadRequestException;
import com.arenaos.exception.NotFoundException;
import com.arenaos.repository.MatchRepository;
import com.arenaos.repository.RegistrationRepository;
import com.arenaos.repository.TournamentRepository;
import com.arenaos.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class MatchService {

    private final MatchRepository matchRepository;
    private final TournamentRepository tournamentRepository;
    private final RegistrationRepository registrationRepository;
    private final UserRepository userRepository;
    private final LeaderboardService leaderboardService;

    @Transactional
    public List<MatchResponse> generateMatches(Long tournamentId) {
        Tournament t = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new NotFoundException("Tournament not found"));
        if (matchRepository.countByTournament_Id(tournamentId) > 0) {
            throw new BadRequestException("Bracket has already been generated for this tournament.");
        }
        List<Registration> regs = registrationRepository.findByTournament_Id(tournamentId).stream()
                .filter(r -> r.getStatus() == RegistrationStatus.REGISTERED).toList();
        if (regs.size() < 2) throw new BadRequestException("Need at least 2 registered players");

        t.setStatus(com.arenaos.enums.TournamentStatus.REGISTRATION_CLOSED);
        tournamentRepository.save(t);

        List<User> players = regs.stream().map(Registration::getUser).toList();
        List<Match> created = new ArrayList<>();
        // pair players: (0,1), (2,3), ...
        for (int i = 0; i + 1 < players.size(); i += 2) {
            Match m = new Match();
            m.setTournament(t);
            m.setRound(1);
            m.setMatchNumber((i / 2) + 1);
            m.setPlayer1(players.get(i));
            m.setPlayer2(players.get(i + 1));
            m.setStatus(MatchStatus.SCHEDULED);
            m.setScheduledAt(t.getStartTime());
            created.add(matchRepository.save(m));
        }
        // if odd number, last player gets a bye: auto-win? skip for simplicity
        return created.stream().map(this::toResponse).toList();
    }

    @Transactional
    public MatchResponse enterResult(Long matchId, MatchResultRequest req) {
        Match m = matchRepository.findById(matchId).orElseThrow(() -> new NotFoundException("Match not found"));
        if (req.getStatus() != null) {
            try { m.setStatus(MatchStatus.valueOf(req.getStatus())); } catch (Exception ignored) {}
        }
        if (req.getScore1() != null) m.setScore1(req.getScore1());
        if (req.getScore2() != null) m.setScore2(req.getScore2());
        if (req.getWinnerId() != null) {
            User w = userRepository.findById(req.getWinnerId()).orElseThrow(() -> new NotFoundException("Winner not found"));
            m.setWinner(w);
        }
        matchRepository.save(m);

        if (m.getStatus() == MatchStatus.COMPLETED && m.getWinner() != null) {
            // update leaderboard for both players if tournament has a game
            Tournament t = m.getTournament();
            if (t.getGame() != null) {
                User loser = m.getWinner().getId().equals(m.getPlayer1().getId()) ? m.getPlayer2() : m.getPlayer1();
                leaderboardService.recordMatchResult(t.getGame().getId(), m.getWinner().getId(), loser.getId());
            }
        }
        return toResponse(m);
    }

    @Transactional(readOnly = true)
    public List<MatchResponse> listByUser(Long userId) {
        return matchRepository.findByPlayer1_IdOrPlayer2_IdOrderByScheduledAtDesc(userId, userId).stream()
                .map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<MatchResponse> listByTournament(Long tournamentId) {
        return matchRepository.findByTournament_IdOrderByRoundAscIdAsc(tournamentId).stream().map(this::toResponse).toList();
    }

    public MatchResponse toResponse(Match m) {
        MatchResponse r = new MatchResponse();
        r.setId(m.getId());
        r.setTournamentId(m.getTournament().getId());
        r.setRound(m.getRound());
        r.setMatchNumber(m.getMatchNumber());
        if (m.getPlayer1() != null) { r.setPlayer1Id(m.getPlayer1().getId()); r.setPlayer1Name(m.getPlayer1().getDisplayName()); }
        if (m.getPlayer2() != null) { r.setPlayer2Id(m.getPlayer2().getId()); r.setPlayer2Name(m.getPlayer2().getDisplayName()); }
        r.setScheduledAt(m.getScheduledAt());
        r.setStatus(m.getStatus().name());
        r.setScore1(m.getScore1());
        r.setScore2(m.getScore2());
        if (m.getWinner() != null) { r.setWinnerId(m.getWinner().getId()); r.setWinnerName(m.getWinner().getDisplayName()); }
        return r;
    }
}
