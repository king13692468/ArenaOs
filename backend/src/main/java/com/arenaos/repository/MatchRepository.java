package com.arenaos.repository;

import com.arenaos.entity.Match;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MatchRepository extends JpaRepository<Match, Long> {
    List<Match> findByTournament_IdOrderByRoundAscIdAsc(Long tournamentId);
    List<Match> findByPlayer1_IdOrPlayer2_IdOrderByScheduledAtDesc(Long p1, Long p2);
    long countByTournament_Id(Long tournamentId);
}
