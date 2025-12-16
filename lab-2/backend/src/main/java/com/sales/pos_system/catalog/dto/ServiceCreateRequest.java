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

    /**
     * Display flag: true = shown as fee on receipt, false = regular service (default)
     */
    private Boolean isFee;

    /**
     * Parent service ID for creating sub-variants (e.g., "Deep Tissue Massage" -> parent: "Massage")
     */
    private UUID parentId;
}
