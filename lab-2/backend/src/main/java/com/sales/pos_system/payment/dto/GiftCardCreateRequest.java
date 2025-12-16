package com.sales.pos_system.payment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class GiftCardCreateRequest {

    @NotNull
    private UUID merchantId;

    @NotBlank
    private String code;

    @NotNull
    @Positive
    private Integer balanceCents;

    private LocalDateTime expiresAt;
}
