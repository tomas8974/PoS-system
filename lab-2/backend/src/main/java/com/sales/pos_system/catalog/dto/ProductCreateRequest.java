package com.sales.pos_system.catalog.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

@Data
@Builder
public class ProductCreateRequest {
    @NotBlank
    private String name;

    private String sku;

    private String description;

    @NotNull
    @Positive
    private BigDecimal basePrice;

    private UUID taxRateId;

    /**
     * Parent product ID for creating sub-variants (e.g., "Chocolate Milkshake" -> parent: "Milkshake")
     */
    private UUID parentId;
}
