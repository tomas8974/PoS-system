package com.sales.pos_system.pricing.dto;

import com.sales.pos_system.pricing.entity.Tax;
import jakarta.validation.constraints.Positive;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class TaxUpdateRequest {

    private String name;

    private Tax.TaxType type;

    @Positive(message = "Tax value must be positive")
    private BigDecimal value;

    private Boolean isActive;
}
