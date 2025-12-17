package com.sales.pos_system.audit.repository;

import com.sales.pos_system.audit.entity.ActionLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface ActionLogRepository extends JpaRepository<ActionLog, Long> {

    List<ActionLog> findByActorUserId(UUID userId);

    List<ActionLog> findByTargetTypeAndTargetId(String targetType, UUID targetId);

    List<ActionLog> findByActionType(String actionType);

    // Paginated queries
    Page<ActionLog> findAllByOrderByCreatedAtDesc(Pageable pageable);

    Page<ActionLog> findByActorUserIdOrderByCreatedAtDesc(UUID actorUserId, Pageable pageable);

    Page<ActionLog> findByActionTypeOrderByCreatedAtDesc(String actionType, Pageable pageable);

    // Query by merchantId stored in dataAfter JSON field
    @Query(value = "SELECT * FROM action_logs WHERE data_after->>'merchantId' = :merchantId ORDER BY created_at DESC",
           countQuery = "SELECT COUNT(*) FROM action_logs WHERE data_after->>'merchantId' = :merchantId",
           nativeQuery = true)
    Page<ActionLog> findByMerchantId(@Param("merchantId") String merchantId, Pageable pageable);

    // Query by merchantId and action type
    @Query(value = "SELECT * FROM action_logs WHERE data_after->>'merchantId' = :merchantId AND action_type = :actionType ORDER BY created_at DESC",
           countQuery = "SELECT COUNT(*) FROM action_logs WHERE data_after->>'merchantId' = :merchantId AND action_type = :actionType",
           nativeQuery = true)
    Page<ActionLog> findByMerchantIdAndActionType(@Param("merchantId") String merchantId, @Param("actionType") String actionType, Pageable pageable);

    // Query by merchantId and date range
    @Query(value = "SELECT * FROM action_logs WHERE data_after->>'merchantId' = :merchantId AND created_at BETWEEN :from AND :to ORDER BY created_at DESC",
           countQuery = "SELECT COUNT(*) FROM action_logs WHERE data_after->>'merchantId' = :merchantId AND created_at BETWEEN :from AND :to",
           nativeQuery = true)
    Page<ActionLog> findByMerchantIdAndDateRange(@Param("merchantId") String merchantId, @Param("from") LocalDateTime from, @Param("to") LocalDateTime to, Pageable pageable);

    // Get distinct action types for filter dropdown
    @Query("SELECT DISTINCT a.actionType FROM ActionLog a ORDER BY a.actionType")
    List<String> findDistinctActionTypes();

    // Get distinct target types for filter dropdown
    @Query("SELECT DISTINCT a.targetType FROM ActionLog a ORDER BY a.targetType")
    List<String> findDistinctTargetTypes();
}
