package com.sales.pos_system.payment.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class GiftCardBalanceResponse {
    private String code;
    private Integer balanceCents;
    private Boolean isValid;
}
