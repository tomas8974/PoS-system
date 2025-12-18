package com.sales.pos_system.order.dto;

import com.sales.pos_system.pricing.entity.Tax;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

@Data
@Builder
public class OrderTaxResponse {

    private UUID id;
    private UUID taxId;
    private String taxName;
    private Tax.TaxType appliedType;
    private BigDecimal appliedValue;
    private Integer taxAmountCents;

    /**
     * Display-friendly representation of the applied tax value.
     */
    private String displayValue;
}
