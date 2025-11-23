package com.sales.pos_system.reservation.dto;

import com.sales.pos_system.common.enums.ReservationStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ReservationStatusUpdateRequest {
    @NotNull
    private ReservationStatus status;
}
