package com.sales.pos_system.audit.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ActionLogResponse {
    private Long id;
    private UUID actorUserId;
    private String actorName;
    private String actionType;
    private String targetType;
    private UUID targetId;
    private Map<String, Object> dataBefore;
    private Map<String, Object> dataAfter;
    private LocalDateTime createdAt;
}
