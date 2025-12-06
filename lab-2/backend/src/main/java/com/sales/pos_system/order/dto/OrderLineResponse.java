package com.sales.pos_system.order.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

@Data
@Builder
public class OrderLineResponse {
    private UUID id;
    private UUID productId;
    private UUID serviceId;
    private UUID employeeId;
    private String itemName;
    private Integer quantity;
    private BigDecimal unitPriceCents;
    private BigDecimal lineTotalCents;
}
