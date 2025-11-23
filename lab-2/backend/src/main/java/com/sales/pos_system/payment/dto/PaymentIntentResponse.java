package com.sales.pos_system.payment.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class PaymentIntentResponse {
    private String id;
    private String clientSecret;
    private String status;
}
