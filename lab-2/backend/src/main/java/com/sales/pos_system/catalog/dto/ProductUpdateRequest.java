package com.sales.pos_system.catalog.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class ProductUpdateRequest {
    private String name;
    private String description;
    private BigDecimal basePrice;
}
