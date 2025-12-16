package com.sales.pos_system.pricing.dto;

import com.sales.pos_system.pricing.entity.Discount;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class DiscountResponse {
    private UUID id;
    private String name;
    private String code;
    private Discount.DiscountType discountType;
    private BigDecimal value;
    private Boolean reusable;
    private Boolean isActive;
    private LocalDateTime effectiveFrom;
    private LocalDateTime effectiveTo;
    private List<UUID> eligibleProductIds;
    private List<UUID> eligibleServiceIds;
}
