package com.sales.pos_system.order.dto;

import lombok.Builder;
import lombok.Data;

import java.util.UUID;

@Data
@Builder
public class OrderFeeResponse {

    private UUID id;
    private UUID feeId;
    private String feeName;
    private Integer appliedValue;
    private Integer feeAmountCents;

    /**
     * Display-friendly representation of the fee value (e.g., "5.00")
     */
    private String displayValue;
}
