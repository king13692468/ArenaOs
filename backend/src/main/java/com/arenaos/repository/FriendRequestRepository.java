package com.arenaos.repository;

import com.arenaos.entity.FriendRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FriendRequestRepository extends JpaRepository<FriendRequest, Long> {

    List<FriendRequest> findByReceiverIdAndStatusOrderByCreatedAtDesc(Long receiverId, FriendRequest.Status status);

    boolean existsBySenderIdAndReceiverId(Long senderId, Long receiverId);

    @Query("SELECT fr FROM FriendRequest fr WHERE (fr.sender.id = ?1 AND fr.receiver.id = ?2) OR (fr.sender.id = ?2 AND fr.receiver.id = ?1)")
    List<FriendRequest> findBetween(Long user1, Long user2);

    @Query("SELECT fr FROM FriendRequest fr WHERE fr.sender.id = ?1 AND fr.receiver.id = ?2")
    Optional<FriendRequest> findBySenderIdAndReceiverId(Long senderId, Long receiverId);

    @Modifying
    @Query("DELETE FROM FriendRequest fr WHERE (fr.sender.id = ?1 AND fr.receiver.id = ?2) OR (fr.sender.id = ?2 AND fr.receiver.id = ?1)")
    void deleteBetween(Long user1, Long user2);
}