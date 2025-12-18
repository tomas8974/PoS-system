package com.sales.pos_system.reservation.dto;

import com.sales.pos_system.common.enums.ReservationStatus;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
public class ReservationResponse {
    private UUID id;
    private UUID merchantId;
    private UUID serviceId;
    private String serviceName;
    private UUID employeeId;
    private String employeeName;
    private Map<String, String> customerContact;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private ReservationStatus status;
    private Boolean smsSent;
}
