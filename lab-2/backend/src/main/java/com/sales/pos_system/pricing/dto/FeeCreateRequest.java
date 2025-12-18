package com.sales.pos_system.pricing.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class FeeCreateRequest {

    @NotBlank(message = "Fee name is required")
    private String name;

    @NotNull(message = "Fee value is required")
    @Positive(message = "Fee value must be positive")
    private Integer value;
}
