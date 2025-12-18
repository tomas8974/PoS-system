package com.sales.pos_system.pricing.dto;

import com.sales.pos_system.pricing.entity.Discount;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class DiscountCreateRequest {
    @NotBlank
    private String name;

    private String code;

    @NotNull
    private Discount.DiscountType discountType;

    /**
     * For PERCENTAGE: whole number (e.g., 10 = 10% off)
     * For FIXED_AMOUNT: cents (e.g., 500 = €5.00 off)
     */
    @NotNull
    @Positive
    private Integer value;

    @Builder.Default
    private Boolean reusable = true;

    private LocalDateTime effectiveFrom;
    private LocalDateTime effectiveTo;

    /**
     * NULL = basket-wide discount (whole order)
     * Specific ID = item-specific discount (only that product)
     */
    private UUID productId;
}
