package com.sales.pos_system.payment.dto;

import com.sales.pos_system.common.enums.PaymentMethod;
import jakarta.validation.constraints.NotNull;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class InitiatePaymentRequest {
    @NotNull
    private PaymentMethod method;
}
