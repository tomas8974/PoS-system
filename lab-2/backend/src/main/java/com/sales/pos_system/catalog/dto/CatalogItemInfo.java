package com.sales.pos_system.catalog.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

import com.sales.pos_system.common.enums.CatalogItemType;

@Data
@Builder
public class CatalogItemInfo {
    private UUID id;
    private CatalogItemType type; // "PRODUCT" or "SERVICE"
    private String name;
    private BigDecimal price;
    private UUID taxRateId;
}
