package com.sales.pos_system.pricing.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class PricingResponse {
    private Integer subtotalCents;
    private Integer taxCents;
    private Integer serviceChargeCents;
    private Integer discountCents;
    private Integer totalCents;
}
