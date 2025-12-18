package com.sales.pos_system.pricing.dto;

import jakarta.validation.constraints.Positive;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class FeeUpdateRequest {

    private String name;

    @Positive(message = "Fee value must be positive")
    private Integer value;

    private Boolean isActive;
}
