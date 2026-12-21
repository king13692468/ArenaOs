package com.arenaos.service;

import com.arenaos.dto.UserSearchResultDTO;
import com.arenaos.dto.request.UpdateProfileRequest;
import com.arenaos.dto.response.UserResponse;
import com.arenaos.entity.User;
import com.arenaos.exception.BadRequestException;
import com.arenaos.exception.NotFoundException;
import com.arenaos.repository.UserRepository;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new NotFoundException("Not authenticated");
        }
        Long userId = (Long) auth.getPrincipal();
        return userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("User not found"));
    }

    public User findById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("User not found"));
    }

    public List<UserSearchResultDTO> searchUsers(String query) {
        return userRepository.searchUsers(query).stream()
                .map(u -> new UserSearchResultDTO(u.getId(), u.getUsername(), u.getDisplayName(), u.getPlayerId()))
                .toList();
    }

    @Transactional
    public UserResponse updateProfile(Long userId, UpdateProfileRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("User not found"));

        if (req.getDisplayName() != null && !req.getDisplayName().trim().isEmpty()) {
            user.setDisplayName(req.getDisplayName().trim());
        }

        if (req.getNewPassword() != null && !req.getNewPassword().trim().isEmpty()) {
            if (req.getCurrentPassword() == null || req.getCurrentPassword().isEmpty()) {
                throw new BadRequestException("Current password is required to set a new password");
            }
            if (!passwordEncoder.matches(req.getCurrentPassword(), user.getPasswordHash())) {
                throw new BadRequestException("Incorrect current password");
            }
            if (req.getNewPassword().length() < 8) {
                throw new BadRequestException("New password must be at least 8 characters");
            }
            user.setPasswordHash(passwordEncoder.encode(req.getNewPassword()));
        }

        userRepository.save(user);
        return toResponse(user);
    }

    public UserResponse toResponse(User user) {
        UserResponse r = new UserResponse();
        r.setId(user.getId());
        r.setPlayerId(user.getPlayerId());
        r.setUsername(user.getUsername());
        r.setDisplayName(user.getDisplayName());
        r.setEmail(user.getEmail());
        r.setRole(user.getRole().name());
        r.setCreatedAt(user.getCreatedAt());
        return r;
    }
}