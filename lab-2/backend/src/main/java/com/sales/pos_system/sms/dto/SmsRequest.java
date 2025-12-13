package com.sales.pos_system.sms.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class SmsRequest {
    private String toPhoneNumber;
    private String message;
}
