package com.sales.pos_system.payment.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class GiftCardResponse {

    private UUID id;
    private String code;
    private Integer originalBalanceCents;
    private Integer currentBalanceCents;
    private Boolean isActive;
    private LocalDateTime expiresAt;
    private LocalDateTime createdAt;
}
