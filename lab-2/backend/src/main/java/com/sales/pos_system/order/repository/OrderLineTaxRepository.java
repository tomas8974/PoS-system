package com.sales.pos_system.order.repository;

import com.sales.pos_system.order.entity.OrderLineTax;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface OrderLineTaxRepository extends JpaRepository<OrderLineTax, UUID> {

    /**
     * Find all taxes applied to an order line.
     */
    List<OrderLineTax> findByOrderLineId(UUID orderLineId);

    /**
     * Find a specific tax on an order line.
     */
    Optional<OrderLineTax> findByOrderLineIdAndTaxId(UUID orderLineId, UUID taxId);

    /**
     * Check if a tax is already applied to an order line.
     */
    boolean existsByOrderLineIdAndTaxId(UUID orderLineId, UUID taxId);

    /**
     * Delete all taxes from an order line.
     */
    @Modifying
    @Query("DELETE FROM OrderLineTax olt WHERE olt.orderLine.id = :orderLineId")
    void deleteByOrderLineId(@Param("orderLineId") UUID orderLineId);

    /**
     * Delete a specific tax from an order line.
     */
    @Modifying
    @Query("DELETE FROM OrderLineTax olt WHERE olt.orderLine.id = :orderLineId AND olt.tax.id = :taxId")
    void deleteByOrderLineIdAndTaxId(@Param("orderLineId") UUID orderLineId, @Param("taxId") UUID taxId);

    /**
     * Sum all tax amounts for an order line.
     */
    @Query("SELECT COALESCE(SUM(olt.taxAmountCents), 0) FROM OrderLineTax olt WHERE olt.orderLine.id = :orderLineId")
    int sumTaxAmountCentsByOrderLineId(@Param("orderLineId") UUID orderLineId);

    /**
     * Sum all line taxes for an entire order.
     */
    @Query("SELECT COALESCE(SUM(olt.taxAmountCents), 0) FROM OrderLineTax olt WHERE olt.orderLine.order.id = :orderId")
    int sumTaxAmountCentsByOrderId(@Param("orderId") UUID orderId);
}
