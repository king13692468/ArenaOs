package com.arenaos.service;

import com.arenaos.dto.FriendRequestDTO;
import com.arenaos.dto.UserSearchResultDTO;
import com.arenaos.entity.FriendRequest;
import com.arenaos.entity.Friendship;
import com.arenaos.entity.Notification;
import com.arenaos.entity.User;
import com.arenaos.exception.BadRequestException;
import com.arenaos.exception.NotFoundException;
import com.arenaos.repository.FriendRequestRepository;
import com.arenaos.repository.FriendshipRepository;
import com.arenaos.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.HashSet;

@Service
@RequiredArgsConstructor
public class FriendRequestService {

    private final FriendRequestRepository friendRequestRepo;
    private final FriendshipRepository friendshipRepo;
    private final NotificationRepository notificationRepo;
    private final UserService userService;

    @Transactional
    public FriendRequestDTO sendRequest(Long receiverId) {
        User sender = userService.getCurrentUser();
        User receiver = userService.findById(receiverId);

        if (sender.getId().equals(receiverId)) {
            throw new BadRequestException("You cannot add yourself as a friend");
        }

        // Check receiver's friend request policy
        if (!canSendFriendRequest(sender, receiver)) {
            throw new BadRequestException("This user does not accept friend requests from everyone");
        }

        // Check for existing request from sender to receiver (directional)
        Optional<FriendRequest> existingRequest = friendRequestRepo.findBySenderIdAndReceiverId(sender.getId(), receiverId);

        if (existingRequest.isPresent()) {
            FriendRequest req = existingRequest.get();
            if (req.getStatus() == FriendRequest.Status.PENDING) {
                // Return existing DTO instead of throwing an error, or just return the existing one.
                // The issue here is the frontend is firing the request again.
                // Let's just return the existing one to avoid 400.
                return new FriendRequestDTO(req.getId(), sender.getId(), receiver.getId(), "PENDING", sender.getUsername(), sender.getDisplayName());
            }
            if (req.getStatus() == FriendRequest.Status.ACCEPTED) {
                // Check if they're still friends
                List<Friendship> fs = friendshipRepo.findByUserIdLowOrUserIdHigh(sender.getId(), receiverId);
                boolean areFriends = fs.stream().anyMatch(f ->
                        (f.getUserIdLow().equals(sender.getId()) && f.getUserIdHigh().equals(receiverId)) ||
                        (f.getUserIdLow().equals(receiverId) && f.getUserIdHigh().equals(sender.getId())));
                if (areFriends) {
                    throw new BadRequestException("You are already friends");
                }
                // Convert the stale accepted request back to pending
                req.setStatus(FriendRequest.Status.PENDING);
                req.setCreatedAt(LocalDateTime.now());
                friendRequestRepo.save(req);

                createNotification(receiver, sender.getDisplayName() + " sent you a friend request");
                return new FriendRequestDTO(req.getId(), sender.getId(), receiver.getId(), "PENDING", sender.getUsername(), sender.getDisplayName());
            } else if (req.getStatus() == FriendRequest.Status.DECLINED) {
                // Convert declined request back to pending
                req.setStatus(FriendRequest.Status.PENDING);
                req.setCreatedAt(LocalDateTime.now());
                friendRequestRepo.save(req);

                createNotification(receiver, sender.getDisplayName() + " sent you a friend request");
                return new FriendRequestDTO(req.getId(), sender.getId(), receiver.getId(), "PENDING", sender.getUsername(), sender.getDisplayName());
            }
        }

        // No existing request from sender to receiver, create new one
        FriendRequest req = new FriendRequest();
        req.setSender(sender);
        req.setReceiver(receiver);
        req.setStatus(FriendRequest.Status.PENDING);
        req.setCreatedAt(LocalDateTime.now());
        try {
            friendRequestRepo.save(req);
        } catch (DataIntegrityViolationException e) {
            throw new BadRequestException("Request already pending");
        }

        createNotification(receiver, sender.getDisplayName() + " sent you a friend request");
        return new FriendRequestDTO(req.getId(), sender.getId(), receiver.getId(), "PENDING", sender.getUsername(), sender.getDisplayName());
    }

    private boolean canSendFriendRequest(User sender, User receiver) {
        String policy = receiver.getFriendRequestPolicy();
        if (policy == null) {
            return true; // Default: everyone can send
        }
        switch (policy) {
            case "EVERYONE":
                return true;
            case "FRIENDS_OF_FRIENDS":
                // Check if they have mutual friends
                return hasMutualFriend(sender, receiver);
            case "NO_ONE":
                return false;
            default:
                return true; // Default to EVERYONE for unknown policies
        }
    }

    private boolean hasMutualFriend(User user1, User user2) {
        List<Friendship> user1Friends = friendshipRepo.findByUserIdLowOrUserIdHigh(user1.getId(), user1.getId());
        List<Friendship> user2Friends = friendshipRepo.findByUserIdLowOrUserIdHigh(user2.getId(), user2.getId());

        if (user1Friends.isEmpty() || user2Friends.isEmpty()) {
            return false;
        }

        // Get friend IDs for user1
        Set<Long> user1FriendIds = new HashSet<>();
        for (Friendship f : user1Friends) {
            Long friendId = f.getUserIdLow().equals(user1.getId()) ? f.getUserIdHigh() : f.getUserIdLow();
            user1FriendIds.add(friendId);
        }

        // Check if any of user2's friends are in user1's friend list
        for (Friendship f : user2Friends) {
            Long friendId = f.getUserIdLow().equals(user2.getId()) ? f.getUserIdHigh() : f.getUserIdLow();
            if (user1FriendIds.contains(friendId)) {
                return true;
            }
        }

        return false;
    }

    private void createNotification(User user, String message) {
        Notification n = new Notification();
        n.setUser(user);
        n.setType(Notification.Type.FRIEND_REQUEST);
        n.setMessage(message);
        n.setRead(false);
        n.setCreatedAt(LocalDateTime.now());
        notificationRepo.save(n);
    }

    public List<FriendRequestDTO> getPendingRequests() {
        User me = userService.getCurrentUser();
        return friendRequestRepo.findByReceiverIdAndStatusOrderByCreatedAtDesc(me.getId(), FriendRequest.Status.PENDING)
                .stream()
                .map(r -> new FriendRequestDTO(r.getId(), r.getSender().getId(), r.getReceiver().getId(), r.getStatus().name(), r.getSender().getUsername(), r.getSender().getDisplayName()))
                .toList();
    }

    @Transactional
    public FriendRequestDTO acceptRequest(Long requestId) {
        FriendRequest req = friendRequestRepo.findById(requestId)
                .orElseThrow(() -> new NotFoundException("Request not found"));

        User me = userService.getCurrentUser();
        if (!req.getReceiver().getId().equals(me.getId())) {
            throw new BadRequestException("Not your request");
        }
        if (req.getStatus() != FriendRequest.Status.PENDING) {
            throw new BadRequestException("Request is not pending");
        }

        req.setStatus(FriendRequest.Status.ACCEPTED);
        friendRequestRepo.save(req);

        Long a = req.getSender().getId();
        Long b = req.getReceiver().getId();
        Long low = a < b ? a : b;
        Long high = a < b ? b : a;
        List<Friendship> existingFs = friendshipRepo.findByUserIdLowOrUserIdHigh(low, high);
        boolean alreadyFriends = existingFs.stream().anyMatch(f ->
                (f.getUserIdLow().equals(low) && f.getUserIdHigh().equals(high)));
        if (!alreadyFriends) {
            Friendship f = new Friendship();
            f.setUserIdLow(low);
            f.setUserIdHigh(high);
            f.setCreatedAt(LocalDateTime.now());
            try {
                friendshipRepo.save(f);
            } catch (DataIntegrityViolationException ignored) {
                // friendship already exists; ignore
            }
        }

        Notification n = new Notification();
        n.setUser(req.getSender());
        n.setType(Notification.Type.FRIEND_REQUEST);
        n.setMessage("Your friend request was accepted by " + req.getReceiver().getDisplayName());
        n.setRead(false);
        n.setCreatedAt(LocalDateTime.now());
        notificationRepo.save(n);

        return new FriendRequestDTO(req.getId(), req.getSender().getId(), req.getReceiver().getId(), "ACCEPTED", req.getSender().getUsername(), req.getSender().getDisplayName());
    }

    @Transactional
    public void declineRequest(Long requestId) {
        FriendRequest req = friendRequestRepo.findById(requestId)
                .orElseThrow(() -> new NotFoundException("Request not found"));

        User me = userService.getCurrentUser();
        if (!req.getReceiver().getId().equals(me.getId())) {
            throw new BadRequestException("Not your request");
        }
        req.setStatus(FriendRequest.Status.DECLINED);
        friendRequestRepo.save(req);
    }

    public List<UserSearchResultDTO> getFriends() {
        User me = userService.getCurrentUser();
        List<Friendship> friendships = friendshipRepo.findByUserIdLowOrUserIdHigh(me.getId(), me.getId());
        return friendships.stream()
                .map(f -> {
                    Long friendId = f.getUserIdLow().equals(me.getId()) ? f.getUserIdHigh() : f.getUserIdLow();
                    User other = userService.findById(friendId);
                    return new UserSearchResultDTO(other.getId(), other.getUsername(), other.getDisplayName(), other.getPlayerId());
                })
                .toList();
    }

    @Transactional
    public void removeFriend(Long friendId) {
        User me = userService.getCurrentUser();
        friendshipRepo.deleteByUsers(me.getId(), friendId);
        friendRequestRepo.deleteBetween(me.getId(), friendId);
    }
}