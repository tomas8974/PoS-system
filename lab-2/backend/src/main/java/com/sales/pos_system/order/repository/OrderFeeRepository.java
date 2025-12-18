package com.sales.pos_system.order.repository;

import com.sales.pos_system.order.entity.OrderFee;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface OrderFeeRepository extends JpaRepository<OrderFee, UUID> {

    /**
     * Find all fees applied to an order.
     */
    List<OrderFee> findByOrderId(UUID orderId);

    /**
     * Find a specific fee on an order.
     */
    Optional<OrderFee> findByOrderIdAndFeeId(UUID orderId, UUID feeId);

    /**
     * Check if a fee is already applied to an order.
     */
    boolean existsByOrderIdAndFeeId(UUID orderId, UUID feeId);

    /**
     * Delete all fees from an order.
     */
    @Modifying
    @Query("DELETE FROM OrderFee of WHERE of.order.id = :orderId")
    void deleteByOrderId(@Param("orderId") UUID orderId);

    /**
     * Delete a specific fee from an order.
     */
    @Modifying
    @Query("DELETE FROM OrderFee of WHERE of.order.id = :orderId AND of.fee.id = :feeId")
    void deleteByOrderIdAndFeeId(@Param("orderId") UUID orderId, @Param("feeId") UUID feeId);

    /**
     * Sum all fee amounts for an order.
     */
    @Query("SELECT COALESCE(SUM(of.feeAmountCents), 0) FROM OrderFee of WHERE of.order.id = :orderId")
    int sumFeeAmountCentsByOrderId(@Param("orderId") UUID orderId);
}
