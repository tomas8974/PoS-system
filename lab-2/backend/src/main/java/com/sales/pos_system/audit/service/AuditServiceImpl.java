package com.sales.pos_system.audit.service;

import com.sales.pos_system.audit.dto.ActionLogResponse;
import com.sales.pos_system.audit.entity.ActionLog;
import com.sales.pos_system.audit.repository.ActionLogRepository;
import com.sales.pos_system.user.entity.User;
import com.sales.pos_system.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class AuditServiceImpl implements AuditService {

    private final ActionLogRepository actionLogRepository;
    private final UserRepository userRepository;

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

    @Override
    @Transactional(readOnly = true)
    public Page<ActionLogResponse> getLogsByMerchant(UUID merchantId, Pageable pageable) {
        return actionLogRepository.findByMerchantId(merchantId.toString(), withNativeSort(pageable))
                .map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ActionLogResponse> getLogsByMerchantAndActionType(UUID merchantId, String actionType, Pageable pageable) {
        return actionLogRepository.findByMerchantIdAndActionType(merchantId.toString(), actionType, withNativeSort(pageable))
                .map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ActionLogResponse> getLogsByMerchantAndDateRange(UUID merchantId, LocalDateTime from, LocalDateTime to, Pageable pageable) {
        return actionLogRepository.findByMerchantIdAndDateRange(merchantId.toString(), from, to, withNativeSort(pageable))
                .map(this::toResponse);
    }

    /**
     * Creates a Pageable with sorting by the native column name 'created_at'.
     * Native queries need the actual database column name, not the JPA field name.
     */
    private Pageable withNativeSort(Pageable pageable) {
        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(),
                Sort.by(Sort.Direction.DESC, "created_at"));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ActionLogResponse> getAllLogs(Pageable pageable) {
        return actionLogRepository.findAllByOrderByCreatedAtDesc(pageable)
                .map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public List<String> getDistinctActionTypes() {
        return actionLogRepository.findDistinctActionTypes();
    }

    @Override
    @Transactional(readOnly = true)
    public List<String> getDistinctTargetTypes() {
        return actionLogRepository.findDistinctTargetTypes();
    }

    @Override
    public ActionLogResponse toResponse(ActionLog log) {
        String actorName = null;
        if (log.getActorUserId() != null) {
            User actor = userRepository.findById(log.getActorUserId()).orElse(null);
            if (actor != null) {
                actorName = actor.getFullName();
            }
        }

        return ActionLogResponse.builder()
                .id(log.getId())
                .actorUserId(log.getActorUserId())
                .actorName(actorName != null ? actorName : "System")
                .actionType(log.getActionType())
                .targetType(log.getTargetType())
                .targetId(log.getTargetId())
                .dataBefore(log.getDataBefore())
                .dataAfter(log.getDataAfter())
                .createdAt(log.getCreatedAt())
                .build();
    }
}
