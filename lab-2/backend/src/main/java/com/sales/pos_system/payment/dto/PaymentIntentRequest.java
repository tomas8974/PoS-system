package com.sales.pos_system.payment.dto;

import com.sales.pos_system.common.enums.PaymentMethod;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Builder;
import lombok.Data;

import java.util.UUID;

@Data
@Builder
public class PaymentIntentRequest {
    @NotNull
    private UUID orderId;

    @NotNull
    @Positive
    private Integer amountCents;

    @NotNull
    private PaymentMethod method;
}
