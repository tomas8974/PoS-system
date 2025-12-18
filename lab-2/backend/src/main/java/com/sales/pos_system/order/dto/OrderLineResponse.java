package com.sales.pos_system.order.dto;

import lombok.Builder;
import lombok.Data;

import java.util.UUID;

@Data
@Builder
public class OrderLineResponse {
    private UUID id;
    private UUID productId;
    private UUID serviceId;
    private UUID employeeId;
    private java.util.List<OrderTaxResponse> taxes;
    private UUID discountId;
    private UUID variationId;
    private String variationName;
    private Integer variationPriceModifierCents;
    private String itemName;
    private Integer quantity;
    private Integer unitPriceCents;
    private Integer lineTotalCents;
    private Boolean isFee; // true if this is a service with isFee=true
}
