package com.arenaos.service;

import com.arenaos.dto.response.GameResponse;
import com.arenaos.entity.Game;
import com.arenaos.repository.GameRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class GameService {

    private final GameRepository gameRepository;

    public List<GameResponse> listGames() {
        return gameRepository.findAll().stream().map(this::toResponse).toList();
    }

    private GameResponse toResponse(Game g) {
        GameResponse r = new GameResponse();
        r.setId(g.getId());
        r.setName(g.getName());
        r.setCoverImage(g.getCoverImage());
        r.setCategory(g.getCategory());
        r.setIsPopular(g.getIsPopular());
        return r;
    }
}
