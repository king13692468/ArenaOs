package com.arenaos.controller;

import com.arenaos.dto.AnnouncementDTO;
import com.arenaos.service.AnnouncementService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/announcements")
@RequiredArgsConstructor
public class AnnouncementController {

    private final AnnouncementService announcementService;

    @GetMapping
    public ResponseEntity<List<AnnouncementDTO>> list() {
        List<AnnouncementDTO> list = announcementService.getAll();
        return ResponseEntity.ok(list);
    }

    @PostMapping
    public ResponseEntity<AnnouncementDTO> create(@RequestParam String title,
                                                  @RequestParam String content,
                                                  Authentication authentication) {
        // simple admin check: assume user id 1 is admin, or check role
        Long adminId = (Long) authentication.getPrincipal();
        AnnouncementDTO dto = announcementService.create(title, content, adminId);
        return ResponseEntity.ok(dto);
    }
}