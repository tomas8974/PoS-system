package com.sales.pos_system.pricing.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
public class TaxRateCreateRequest {
    @NotBlank
    private String name;

    @NotNull
    private BigDecimal ratePercent;

    @NotNull
    private LocalDateTime effectiveFrom;

    private LocalDateTime effectiveTo;
}
