package com.arenaos.service;

import com.arenaos.dto.NotificationDTO;
import com.arenaos.entity.Notification;
import com.arenaos.entity.User;
import com.arenaos.exception.NotFoundException;
import com.arenaos.repository.NotificationRepository;
import com.arenaos.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepo;
    private final UserRepository userRepository;
    private final UserService userService;

    public List<NotificationDTO> getAll() {
        User me = userService.getCurrentUser(); // will add userService dependency
        return notificationRepo.findByUserIdOrderByCreatedAtDesc(me.getId())
                .stream()
                .map(n -> new NotificationDTO(n.getId(), n.getType().name(), n.getMessage(), n.isRead(), n.getCreatedAt().toString()))
                .toList();
    }

    @Transactional
    public void markRead(Long id) {
        Notification n = notificationRepo.findById(id)
                .orElseThrow(() -> new NotFoundException("Notification not found"));
        n.setRead(true);
        notificationRepo.save(n);
    }

    @Transactional
    public void markAllRead() {
        User me = userService.getCurrentUser();
        List<Notification> list = notificationRepo.findByUserIdOrderByCreatedAtDesc(me.getId());
        list.forEach(n -> n.setRead(true));
        notificationRepo.saveAll(list);
    }

    public void createMatchResultNotification(Long matchId, Long p1Id, Long p2Id) {
        String msg = "Your match result has been updated";
        List<Long> ids = List.of(p1Id, p2Id);
        ids.forEach(id -> {
            User player = userRepository.findById(id).orElse(null);
            if (player == null) return;
            Notification n = new Notification();
            n.setUser(player);
            n.setType(Notification.Type.MATCH_RESULT);
            n.setMessage(msg);
            n.setRead(false);
            n.setCreatedAt(LocalDateTime.now());
            notificationRepo.save(n);
        });
    }
}