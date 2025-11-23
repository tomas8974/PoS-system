package com.sales.pos_system.reservation.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
public class ReservationCreateRequest {
    @NotNull
    private UUID serviceId;

    @NotNull
    private UUID employeeId;

    @NotNull
    private LocalDateTime startTime;

    private Map<String, String> customerContact; // {name, phone, email}
}
