package com.arenaos.repository;

import com.arenaos.entity.Registration;
import com.arenaos.enums.RegistrationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface RegistrationRepository extends JpaRepository<Registration, Long> {

    List<Registration> findByUser_Id(Long userId);

    Optional<Registration> findByTournament_IdAndUser_Id(Long tournamentId, Long userId);

    @Query("SELECT COUNT(r) FROM Registration r WHERE r.tournament.id = :tid AND r.status = :status")
    long countByTournamentAndStatus(@Param("tid") Long tournamentId, @Param("status") RegistrationStatus status);

    List<Registration> findByTournament_Id(Long tournamentId);
}
