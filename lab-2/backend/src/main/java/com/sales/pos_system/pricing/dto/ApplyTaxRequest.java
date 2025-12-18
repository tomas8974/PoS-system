package com.sales.pos_system.pricing.dto;

import jakarta.validation.constraints.NotEmpty;
import lombok.Builder;
import lombok.Data;

import java.util.List;
import java.util.UUID;

@Data
@Builder
public class ApplyTaxRequest {

    @NotEmpty(message = "At least one tax ID is required")
    private List<UUID> taxIds;
}
