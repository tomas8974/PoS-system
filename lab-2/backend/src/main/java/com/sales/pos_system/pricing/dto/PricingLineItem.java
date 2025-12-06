package com.sales.pos_system.pricing.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

@Data
@Builder
public class PricingLineItem {
    private UUID itemId;
    private BigDecimal quantity;
    private BigDecimal unitPriceCents;
    private UUID taxRateId;
}
