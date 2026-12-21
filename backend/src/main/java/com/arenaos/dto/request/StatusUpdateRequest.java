package com.arenaos.dto.request;

import com.arenaos.enums.TournamentStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class StatusUpdateRequest {
    @NotNull
    private TournamentStatus status;
}
