package com.sales.pos_system.order.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TipRequest {
    @NotNull(message = "Tip amount is required")
    @Min(value = 0, message = "Tip amount cannot be negative")
    private Integer tipCents;
}
