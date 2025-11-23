package com.sales.pos_system.order.repository;

import com.sales.pos_system.common.enums.OrderStatus;
import com.sales.pos_system.order.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface OrderRepository extends JpaRepository<Order, UUID> {

    List<Order> findByMerchantId(UUID merchantId);

    List<Order> findByMerchantIdAndStatus(UUID merchantId, OrderStatus status);

    Optional<Order> findByIdAndMerchantId(UUID id, UUID merchantId);

    List<Order> findByCreatedById(UUID userId);
}
