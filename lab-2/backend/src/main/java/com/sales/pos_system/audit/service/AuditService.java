package com.sales.pos_system.audit.service;

import com.sales.pos_system.audit.entity.ActionLog;

import java.util.Map;
import java.util.UUID;

public interface AuditService {

    void logAction(UUID actorUserId, String actionType, String targetType,
                   UUID targetId, Map<String, Object> dataBefore, Map<String, Object> dataAfter);

    ActionLog getLogById(Long id);
}
