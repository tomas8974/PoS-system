package com.sales.pos_system.order.repository;

import com.sales.pos_system.order.entity.OrderTax;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface OrderTaxRepository extends JpaRepository<OrderTax, UUID> {

    /**
     * Find all taxes applied to an order.
     */
    List<OrderTax> findByOrderId(UUID orderId);

    /**
     * Find a specific tax on an order.
     */
    Optional<OrderTax> findByOrderIdAndTaxId(UUID orderId, UUID taxId);

    /**
     * Check if a tax is already applied to an order.
     */
    boolean existsByOrderIdAndTaxId(UUID orderId, UUID taxId);

    /**
     * Delete all taxes from an order.
     */
    @Modifying
    @Query("DELETE FROM OrderTax ot WHERE ot.order.id = :orderId")
    void deleteByOrderId(@Param("orderId") UUID orderId);

    /**
     * Delete a specific tax from an order.
     */
    @Modifying
    @Query("DELETE FROM OrderTax ot WHERE ot.order.id = :orderId AND ot.tax.id = :taxId")
    void deleteByOrderIdAndTaxId(@Param("orderId") UUID orderId, @Param("taxId") UUID taxId);

    /**
     * Sum all tax amounts for an order.
     */
    @Query("SELECT COALESCE(SUM(ot.taxAmountCents), 0) FROM OrderTax ot WHERE ot.order.id = :orderId")
    int sumTaxAmountCentsByOrderId(@Param("orderId") UUID orderId);
}
