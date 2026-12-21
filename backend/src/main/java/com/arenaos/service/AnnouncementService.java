package com.arenaos.service;

import com.arenaos.dto.AnnouncementDTO;
import com.arenaos.entity.Announcement;
import com.arenaos.entity.User;
import com.arenaos.exception.NotFoundException;
import com.arenaos.repository.AnnouncementRepository;
import com.arenaos.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AnnouncementService {

    private final AnnouncementRepository announcementRepo;
    private final UserRepository userRepository;

    public List<AnnouncementDTO> getAll() {
        return announcementRepo.findAllByOrderByCreatedAtDesc().stream()
                .map(a -> new AnnouncementDTO(a.getId(), a.getTitle(), a.getContent(),
                        a.getCreatedBy().getUsername(), a.getCreatedAt().toString()))
                .toList();
    }

    @Transactional
    public AnnouncementDTO create(String title, String content, Long adminId) {
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new NotFoundException("Admin not found"));

        Announcement a = new Announcement();
        a.setTitle(title);
        a.setContent(content);
        a.setCreatedBy(admin);
        a.setCreatedAt(LocalDateTime.now());
        Announcement saved = announcementRepo.save(a);

        return new AnnouncementDTO(saved.getId(), saved.getTitle(), saved.getContent(),
                saved.getCreatedBy().getUsername(), saved.getCreatedAt().toString());
    }
}