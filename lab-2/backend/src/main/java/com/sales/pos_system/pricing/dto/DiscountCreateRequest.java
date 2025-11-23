package com.sales.pos_system.pricing.dto;

import com.sales.pos_system.pricing.entity.Discount;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
public class DiscountCreateRequest {
    @NotBlank
    private String name;

    private String code;

    @NotNull
    private Discount.DiscountType discountType;

    @NotNull
    private BigDecimal value;

    private LocalDateTime effectiveFrom;
    private LocalDateTime effectiveTo;
}
