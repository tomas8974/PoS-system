package com.sales.pos_system.order.dto;

import com.sales.pos_system.common.enums.OrderStatus;
import com.sales.pos_system.common.enums.PaymentStatus;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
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
    private BigDecimal totalCents;
    private LocalDateTime createdAt;
    private LocalDateTime closedAt;
    private UUID discountId;
    private List<OrderTaxResponse> taxes;
    private List<OrderFeeResponse> fees;

    // Order-level totals (persisted when order closes)
    private Integer tipCents;
    private Integer subtotalCents;
    private Integer taxCents;
    private Integer discountCents;
    private Integer feeCents;
}
