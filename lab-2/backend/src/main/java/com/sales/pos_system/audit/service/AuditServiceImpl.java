package com.sales.pos_system.audit.service;

import com.sales.pos_system.audit.entity.ActionLog;
import com.sales.pos_system.audit.repository.ActionLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class AuditServiceImpl implements AuditService {

    private final ActionLogRepository actionLogRepository;

    @Override
    public void logAction(UUID actorUserId, String actionType, String targetType,
                          UUID targetId, Map<String, Object> dataBefore, Map<String, Object> dataAfter) {
        ActionLog log = ActionLog.builder()
                .actorUserId(actorUserId)
                .actionType(actionType)
                .targetType(targetType)
                .targetId(targetId)
                .dataBefore(dataBefore)
                .dataAfter(dataAfter)
                .build();

        actionLogRepository.save(log);
    }

    @Override
    @Transactional(readOnly = true)
    public ActionLog getLogById(Long id) {
        return actionLogRepository.findById(id).orElse(null);
    }
}
