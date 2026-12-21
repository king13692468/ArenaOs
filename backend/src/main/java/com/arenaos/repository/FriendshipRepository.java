package com.arenaos.repository;

import com.arenaos.entity.Friendship;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FriendshipRepository extends JpaRepository<Friendship, Long> {

    List<Friendship> findByUserIdLowOrUserIdHigh(Long userIdLow, Long userIdHigh);

    @Modifying
    @Query("DELETE FROM Friendship f WHERE (f.userIdLow = :u1 AND f.userIdHigh = :u2) OR (f.userIdLow = :u2 AND f.userIdHigh = :u1)")
    void deleteByUsers(@Param("u1") Long u1, @Param("u2") Long u2);
}