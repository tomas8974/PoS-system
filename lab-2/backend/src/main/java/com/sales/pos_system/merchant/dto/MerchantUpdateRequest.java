package com.sales.pos_system.merchant.dto;

import com.sales.pos_system.common.enums.MerchantPlan;
import lombok.Builder;
import lombok.Data;

import java.util.Map;

@Data
@Builder
public class MerchantUpdateRequest {
    private String name;
    private String email;
    private String phone;
    private Map<String, Object> address;
    private MerchantPlan plan;
}
