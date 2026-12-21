package com.arenaos.repository;

import com.arenaos.entity.Tournament;
import com.arenaos.enums.TournamentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface TournamentRepository extends JpaRepository<Tournament, Long> {

    Optional<Tournament> findBySlug(String slug);

    @Query("SELECT COALESCE(SUM(t.prizePool), 0) FROM Tournament t")
    long sumPrizePool();

    @Query("""
        SELECT t FROM Tournament t
        WHERE (:search IS NULL OR LOWER(t.title) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(t.game.name) LIKE LOWER(CONCAT('%', :search, '%')))
          AND (:gameId IS NULL OR t.game.id = :gameId)
          AND (:status IS NULL OR t.status = :status)
          AND (:platform IS NULL OR t.platform = :platform)
          AND (:includeDrafts = true OR t.status <> com.arenaos.enums.TournamentStatus.DRAFT)
        """)
    List<Tournament> search(
            @Param("search") String search,
            @Param("gameId") Long gameId,
            @Param("status") TournamentStatus status,
            @Param("platform") com.arenaos.enums.Platform platform,
            @Param("includeDrafts") boolean includeDrafts
    );
}
