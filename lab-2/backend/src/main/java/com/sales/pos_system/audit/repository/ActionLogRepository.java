package com.sales.pos_system.audit.repository;

import com.sales.pos_system.audit.entity.ActionLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ActionLogRepository extends JpaRepository<ActionLog, Long> {

    List<ActionLog> findByActorUserId(UUID userId);

    List<ActionLog> findByTargetTypeAndTargetId(String targetType, UUID targetId);

    List<ActionLog> findByActionType(String actionType);
}
