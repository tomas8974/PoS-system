package com.sales.pos_system.audit.service;

import com.sales.pos_system.audit.dto.ActionLogResponse;
import com.sales.pos_system.audit.entity.ActionLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public interface AuditService {

    void logAction(UUID actorUserId, String actionType, String targetType,
                   UUID targetId, Map<String, Object> dataBefore, Map<String, Object> dataAfter);

    ActionLog getLogById(Long id);

    // Paginated query methods
    Page<ActionLogResponse> getLogsByMerchant(UUID merchantId, Pageable pageable);

    Page<ActionLogResponse> getLogsByMerchantAndActionType(UUID merchantId, String actionType, Pageable pageable);

    Page<ActionLogResponse> getLogsByMerchantAndDateRange(UUID merchantId, LocalDateTime from, LocalDateTime to, Pageable pageable);

    Page<ActionLogResponse> getAllLogs(Pageable pageable);

    // Filter options
    List<String> getDistinctActionTypes();

    List<String> getDistinctTargetTypes();

    // Convert entity to response
    ActionLogResponse toResponse(ActionLog log);
}
