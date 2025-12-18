package com.sales.pos_system.order.repository;

import com.sales.pos_system.common.enums.OrderStatus;
import com.sales.pos_system.order.entity.Order;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface OrderRepository extends JpaRepository<Order, UUID> {

    @EntityGraph(attributePaths = {
            "lines",
            "lines.product",
            "lines.service",
            "lines.employee",
            "lines.taxes",
            "taxes",
            "taxes.tax",
            "fees",
            "fees.fee"
    })
    List<Order> findByMerchantId(UUID merchantId);

    @EntityGraph(attributePaths = {
            "lines",
            "lines.product",
            "lines.service",
            "lines.employee",
            "lines.taxes",
            "taxes",
            "taxes.tax",
            "fees",
            "fees.fee"
    })
    Page<Order> findAllOrdersByMerchantId(UUID merchantId, Pageable pageable);

    List<Order> findByMerchantIdAndStatus(UUID merchantId, OrderStatus status);

    Optional<Order> findByIdAndMerchantId(UUID id, UUID merchantId);

    List<Order> findByCreatedById(UUID userId);

    @EntityGraph(attributePaths = {
            "lines",
            "lines.product",
            "lines.service",
            "lines.employee",
            "lines.taxes",
            "taxes",
            "taxes.tax",
            "fees",
            "fees.fee"
    })
    Optional<Order> findDetailedById(UUID id);

    // Active orders (OPEN status only) - paginated
    @EntityGraph(attributePaths = {
            "lines",
            "lines.product",
            "lines.service",
            "lines.employee",
            "lines.taxes",
            "taxes",
            "taxes.tax",
            "fees",
            "fees.fee"
    })
    Page<Order> findByMerchantIdAndStatus(UUID merchantId, OrderStatus status, Pageable pageable);

    // Archived orders (CLOSED, CANCELLED, REFUNDED) - paginated
    @EntityGraph(attributePaths = {
            "lines",
            "lines.product",
            "lines.service",
            "lines.employee",
            "lines.taxes",
            "taxes",
            "taxes.tax",
            "fees",
            "fees.fee"
    })
    @Query("SELECT o FROM Order o WHERE o.merchant.id = :merchantId AND o.status IN :statuses")
    Page<Order> findByMerchantIdAndStatusIn(@Param("merchantId") UUID merchantId,
                                             @Param("statuses") Collection<OrderStatus> statuses,
                                             Pageable pageable);
}
