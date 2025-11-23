package com.sales.pos_system.payment.repository;

import com.sales.pos_system.payment.entity.OrderPayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface OrderPaymentRepository extends JpaRepository<OrderPayment, UUID> {

    List<OrderPayment> findByOrderId(UUID orderId);

    Optional<OrderPayment> findByGatewayRefId(String gatewayRefId);
}
