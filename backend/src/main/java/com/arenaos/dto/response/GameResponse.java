package com.arenaos.dto.response;

import lombok.Data;

@Data
public class GameResponse {
    private Long id;
    private String name;
    private String coverImage;
    private String category;
    private Boolean isPopular;
}
