package com.sales.pos_system.order.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderUpdateRequest {
    private Integer tipCents;
    private Integer discountCents;
    private UUID discountId;      // Order-level discount
    private UUID taxRateId;       // Order-level tax rate
    private List<OrderLineUpdateRequest> items;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OrderLineUpdateRequest {
        private UUID id;
        private Integer quantity;
        private UUID taxRateId;   // Line-level tax rate
        private UUID discountId;  // Line-level discount
    }
}
