package com.sales.pos_system.order.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Builder;
import lombok.Data;

import java.util.UUID;

@Data
@Builder
public class OrderLineCreateRequest {
    private UUID productId;
    private UUID serviceId;
    private UUID employeeId;

    /**
     * ProductVariation ID (e.g., Size: Large). Only applicable when productId is set.
     */
    private UUID variationId;

    @NotNull
    @Positive
    private Integer quantity;

    public boolean isValid() {
        return productId != null || serviceId != null;
    }
}
