package com.sales.pos_system.order.dto;

import com.sales.pos_system.common.enums.OrderStatus;
import com.sales.pos_system.common.enums.PaymentStatus;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class OrderResponse {
    private UUID id;
    private UUID merchantId;
    private UUID createdById;
    private OrderStatus status;
    private PaymentStatus paymentStatus;
    private List<OrderLineResponse> lines;
    private Integer totalCents;
    private LocalDateTime createdAt;
    private LocalDateTime closedAt;
}
