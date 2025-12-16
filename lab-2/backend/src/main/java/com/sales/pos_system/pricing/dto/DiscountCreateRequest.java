package com.sales.pos_system.pricing.dto;

import com.sales.pos_system.pricing.entity.Discount;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class DiscountCreateRequest {
    @NotBlank
    private String name;

    private String code;

    @NotNull
    private Discount.DiscountType discountType;

    @NotNull
    @Positive
    private BigDecimal value;

    @Builder.Default
    private Boolean reusable = true;

    private LocalDateTime effectiveFrom;
    private LocalDateTime effectiveTo;

    private List<UUID> eligibleProductIds;
    private List<UUID> eligibleServiceIds;
}
