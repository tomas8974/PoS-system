package com.sales.pos_system.payment.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RefundResponse {

    private UUID id;
    private UUID orderId;
    private UUID orderPaymentId;
    private Integer amountCents;
    private String reason;
    private LocalDateTime createdAt;
}
