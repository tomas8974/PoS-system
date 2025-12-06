package com.sales.pos_system.catalog.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

@Data
@Builder
public class ServiceResponse {
    private UUID id;
    private String name;
    private String description;
    private Integer durationMinutes;
    private BigDecimal basePrice;
    private UUID taxRateId;
}
