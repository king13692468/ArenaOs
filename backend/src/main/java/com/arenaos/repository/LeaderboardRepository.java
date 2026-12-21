package com.arenaos.repository;

import com.arenaos.entity.LeaderboardEntry;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LeaderboardRepository extends JpaRepository<LeaderboardEntry, Long> {
    List<LeaderboardEntry> findAllByOrderByTotalPointsDesc();
    List<LeaderboardEntry> findByGame_IdOrderByTotalPointsDesc(Long gameId);
    Optional<LeaderboardEntry> findByUser_IdAndGame_Id(Long userId, Long gameId);
}
