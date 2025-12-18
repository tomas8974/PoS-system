package com.sales.pos_system.pricing.dto;

import com.sales.pos_system.pricing.entity.Tax;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

@Data
@Builder
public class TaxResponse {

    private UUID id;
    private String name;
    private Tax.TaxType type;
    private BigDecimal value;
    private Boolean isActive;
    private UUID merchantId;

    /**
     * Display-friendly representation of the tax value.
     * For FLAT: "$2.50" (converted from cents)
     * For PERCENTAGE: "8.5%"
     */
    private String displayValue;
}
