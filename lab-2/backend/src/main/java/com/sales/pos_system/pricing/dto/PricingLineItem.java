package com.sales.pos_system.pricing.dto;

import lombok.Builder;
import lombok.Data;

import java.util.UUID;

@Data
@Builder
public class PricingLineItem {
    private UUID itemId;
    private Integer quantity;
    private Integer unitPriceCents;
    private UUID taxRateId;
}
