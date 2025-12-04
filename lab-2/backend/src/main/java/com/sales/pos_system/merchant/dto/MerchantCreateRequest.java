package com.sales.pos_system.merchant.dto;

import com.sales.pos_system.common.enums.MerchantPlan;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Builder;
import lombok.Data;

import java.util.Map;

@Data
@Builder
public class MerchantCreateRequest {
    @NotBlank
    private String name;
    @Email
    private String email;

    @NotBlank
    private String password;

    private String phone;

    private Map<String, Object> address;

    private MerchantPlan plan;
}
