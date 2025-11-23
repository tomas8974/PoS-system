package com.sales.pos_system.merchant.dto;

import com.sales.pos_system.common.enums.MerchantPlan;
import lombok.Builder;
import lombok.Data;

import java.util.UUID;

@Data
@Builder
public class MerchantResponse {
    private UUID id;
    private String name;
    private String email;
    private String phone;
    private MerchantPlan plan;
}
