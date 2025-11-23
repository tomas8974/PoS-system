package com.sales.pos_system.catalog.dto;

import lombok.Builder;
import lombok.Data;

import java.util.UUID;

@Data
@Builder
public class CatalogItemInfo {
    private UUID id;
    private String type; // "PRODUCT" or "SERVICE"
    private String name;
    private Integer priceCents;
    private UUID taxRateId;
}
