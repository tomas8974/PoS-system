package com.sales.pos_system.inventory.dto;

import lombok.Builder;
import lombok.Data;

import java.util.UUID;

@Data
@Builder
public class StockItemResponse {
    private UUID id;
    private UUID productId;
    private String productName;
    private String productSku;
    private Integer quantityOnHand;
    private Integer reservedQuantity;
    private Integer availableQuantity;
}
