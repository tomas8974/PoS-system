package com.sales.pos_system.catalog.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class ServiceResponse {
    private UUID id;
    private String name;
    private String description;
    private Integer durationMinutes;
    private BigDecimal basePrice;
    private UUID taxRateId;
    private Boolean isFee;
    private UUID parentId;
    private String parentName;
    private List<ServiceChildInfo> children;

    @Data
    @Builder
    public static class ServiceChildInfo {
        private UUID id;
        private String name;
        private BigDecimal basePrice;
    }
}
