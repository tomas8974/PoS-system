package com.sales.pos_system.pricing.dto;

import java.math.BigDecimal;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class PricingResponse {
    private BigDecimal subtotalCents;
    private BigDecimal taxCents;
    private BigDecimal serviceChargeCents;
    private BigDecimal discountCents;
    private BigDecimal totalCents;
}
