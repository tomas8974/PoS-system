package com.sales.pos_system.sms.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class SmsResponse {
    private String messageId;
    private String status;
    private boolean success;
    private String errorMessage;
}
