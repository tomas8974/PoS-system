package com.sales.pos_system.pricing.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class TaxRateResponse {
    private UUID id;
    private String name;
    private BigDecimal ratePercent;
    private LocalDateTime effectiveFrom;
    private LocalDateTime effectiveTo;
    private boolean isActive;
}
