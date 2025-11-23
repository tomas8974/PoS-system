package com.sales.pos_system.payment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class GiftCardPaymentRequest {
    @NotBlank
    private String giftCardCode;

    @NotNull
    @Positive
    private Integer amountCents;
}
