package com.arenaos.controller;

import com.arenaos.dto.UserSearchResultDTO;
import com.arenaos.dto.request.UpdateProfileRequest;
import com.arenaos.dto.response.UserResponse;
import com.arenaos.entity.User;
import com.arenaos.exception.NotFoundException;
import com.arenaos.repository.UserRepository;
import com.arenaos.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final UserRepository userRepository;

    @GetMapping("/search")
    public ResponseEntity<List<UserSearchResultDTO>> search(@RequestParam String query) {
        List<UserSearchResultDTO> results = userService.searchUsers(query);
        return ResponseEntity.ok(results);
    }

    @GetMapping("/{id}")
    public ResponseEntity<UserResponse> getById(@PathVariable Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("User not found"));
        return ResponseEntity.ok(userService.toResponse(user));
    }

    @PutMapping("/profile")
    public ResponseEntity<UserResponse> updateProfile(@Valid @RequestBody UpdateProfileRequest req,
                                                     Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        return ResponseEntity.ok(userService.updateProfile(userId, req));
    }
}
