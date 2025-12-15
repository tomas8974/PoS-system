package com.sales.pos_system.order.dto;

import jakarta.validation.constraints.Min;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DiscountRequest {
    private UUID discountId;
    
    @Min(value = 0, message = "Discount amount cannot be negative")
    private Integer discountCents;
    
    private String discountType;
    
    private Integer discountPercentage;
}
