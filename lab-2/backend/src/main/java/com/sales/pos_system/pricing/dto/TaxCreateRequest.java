package com.sales.pos_system.pricing.dto;

import com.sales.pos_system.pricing.entity.Tax;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class TaxCreateRequest {

    @NotBlank(message = "Tax name is required")
    private String name;

    @NotNull(message = "Tax type is required")
    private Tax.TaxType type;

    @NotNull(message = "Tax value is required")
    @Positive(message = "Tax value must be positive")
    private BigDecimal value;
}
