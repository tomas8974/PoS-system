package com.sales.pos_system.payment.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class RefundResponse {
    private UUID id;
    private UUID orderId;
    private UUID paymentId;
    private Integer amountCents;
    private String reason;
    private LocalDateTime createdAt;
}
