package com.sales.pos_system.payment.dto;

import com.sales.pos_system.common.enums.PaymentStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Response DTO for order balance queries.
 * Used by split payment UI to track remaining amounts.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BalanceResponse {
    private Integer totalCents;
    private Integer paidCents;
    private Integer remainingCents;
    private PaymentStatus paymentStatus;
}
