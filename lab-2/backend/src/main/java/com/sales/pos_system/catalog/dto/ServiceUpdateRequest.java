package com.sales.pos_system.catalog.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ServiceUpdateRequest {
    private String name;
    private String description;
    private Integer durationMinutes;
    private Integer basePriceCents;
}
