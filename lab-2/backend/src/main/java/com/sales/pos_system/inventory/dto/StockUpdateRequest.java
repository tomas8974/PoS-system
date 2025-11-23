package com.sales.pos_system.inventory.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class StockUpdateRequest {
    @NotNull
    private Integer quantityOnHand;
}
