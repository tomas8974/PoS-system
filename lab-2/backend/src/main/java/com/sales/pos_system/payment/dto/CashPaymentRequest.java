package com.sales.pos_system.payment.dto;

import jakarta.validation.constraints.Positive;
import lombok.Builder;
import lombok.Data;

/**
 * Request DTO for recording cash payments.
 * If amountCents is null, the full remaining balance will be paid (backwards compatible).
 * If amountCents is provided, a partial payment for that amount will be recorded.
 */
@Data
@Builder
public class CashPaymentRequest {
    @Positive
    private Integer amountCents;
}
