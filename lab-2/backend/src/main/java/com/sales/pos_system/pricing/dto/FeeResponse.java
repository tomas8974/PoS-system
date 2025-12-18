package com.sales.pos_system.pricing.dto;

import lombok.Builder;
import lombok.Data;

import java.util.UUID;

@Data
@Builder
public class FeeResponse {

    private UUID id;
    private String name;
    private Integer value;
    private Boolean isActive;
    private UUID merchantId;

    /**
     * Display-friendly representation of the fee value.
     * Shows the amount in euros (e.g., "5.00")
     */
    private String displayValue;
}
