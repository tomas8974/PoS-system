package com.sales.pos_system.pricing.dto;

import com.sales.pos_system.pricing.entity.Discount;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class DiscountResponse {
    private UUID id;
    private String name;
    private String code;
    private Discount.DiscountType discountType;
    /**
     * For PERCENTAGE: whole number (10 = 10%)
     * For FIXED_AMOUNT: cents (500 = €5.00)
     */
    private Integer value;
    private Boolean reusable;
    private Boolean isActive;
    private LocalDateTime effectiveFrom;
    private LocalDateTime effectiveTo;
    /**
     * NULL = basket-wide (whole order)
     * Specific ID = item-specific (only that product)
     */
    private UUID productId;
}
