package com.sales.pos_system.catalog.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

@Data
@Builder
public class ServiceCreateRequest {
    @NotBlank
    private String name;

    private String description;

    @Positive
    private Integer durationMinutes;

    @NotNull
    @Positive
    private BigDecimal basePrice;

    private UUID taxRateId;
}
