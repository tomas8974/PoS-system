package com.sales.pos_system.payment.dto;

import com.sales.pos_system.common.enums.PaymentMethod;
import com.sales.pos_system.common.enums.PaymentTransactionStatus;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class PaymentResponse {
    private UUID id;
    private UUID orderId;
    private PaymentMethod paymentMethod;
    private Integer amountCents;
    private PaymentTransactionStatus status;
    private LocalDateTime createdAt;
}
