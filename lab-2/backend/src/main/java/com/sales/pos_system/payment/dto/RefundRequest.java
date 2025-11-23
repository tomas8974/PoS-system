package com.sales.pos_system.payment.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class RefundRequest {
    @NotNull
    @Positive
    private Integer amountCents;

    private String reason;
}
