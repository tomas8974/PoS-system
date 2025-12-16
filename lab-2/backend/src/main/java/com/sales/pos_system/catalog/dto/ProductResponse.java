package com.sales.pos_system.catalog.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class ProductResponse {
    private UUID id;
    private String name;
    private String sku;
    private String description;
    private BigDecimal basePrice;
    private UUID taxRateId;
    private UUID parentId;
    private String parentName;
    private List<ProductChildInfo> children;

    @Data
    @Builder
    public static class ProductChildInfo {
        private UUID id;
        private String name;
        private BigDecimal basePrice;
    }
}
