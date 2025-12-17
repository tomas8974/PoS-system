package com.sales.pos_system.payment.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RefundCreateRequest {

    @NotNull(message = "Order ID is required")
    private UUID orderId;

    // Optional - if null, auto-select first CAPTURED payment
    private UUID orderPaymentId;

    @NotNull(message = "Amount is required")
    @Min(value = 1, message = "Amount must be at least 1 cent")
    private Integer amountCents;

    @NotBlank(message = "Reason is required")
    private String reason;
}
