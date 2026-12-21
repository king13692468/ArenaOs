package com.arenaos.controller;

import com.arenaos.dto.FriendRequestDTO;
import com.arenaos.dto.UserSearchResultDTO;
import com.arenaos.service.FriendRequestService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/friends")
@RequiredArgsConstructor
public class FriendRequestController {

    private final FriendRequestService friendRequestService;

    @PostMapping("/request/{userId}")
    public ResponseEntity<FriendRequestDTO> sendRequest(@PathVariable Long userId, Authentication authentication) {
        FriendRequestDTO dto = friendRequestService.sendRequest(userId);
        return ResponseEntity.ok(dto);
    }

    @GetMapping("/requests")
    public ResponseEntity<List<FriendRequestDTO>> getPending(Authentication authentication) {
        List<FriendRequestDTO> list = friendRequestService.getPendingRequests();
        return ResponseEntity.ok(list);
    }

    @PatchMapping("/request/{requestId}/accept")
    public ResponseEntity<FriendRequestDTO> accept(@PathVariable Long requestId, Authentication authentication) {
        FriendRequestDTO dto = friendRequestService.acceptRequest(requestId);
        return ResponseEntity.ok(dto);
    }

    @PatchMapping("/request/{requestId}/decline")
    public ResponseEntity<Void> decline(@PathVariable Long requestId, Authentication authentication) {
        friendRequestService.declineRequest(requestId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping
    public ResponseEntity<List<UserSearchResultDTO>> listFriends(Authentication authentication) {
        List<UserSearchResultDTO> friends = friendRequestService.getFriends();
        return ResponseEntity.ok(friends);
    }

    @DeleteMapping("/{friendId}")
    public ResponseEntity<Void> removeFriend(@PathVariable Long friendId, Authentication authentication) {
        friendRequestService.removeFriend(friendId);
        return ResponseEntity.noContent().build();
    }
}