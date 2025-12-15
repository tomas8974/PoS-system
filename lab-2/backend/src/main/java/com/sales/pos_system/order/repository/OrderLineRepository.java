package com.sales.pos_system.order.repository;

import com.sales.pos_system.order.entity.OrderLine;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface OrderLineRepository extends JpaRepository<OrderLine, UUID> {

    @EntityGraph(attributePaths = {
            "product",
            "service",
            "employee",
            "taxRate"
    })
    List<OrderLine> findByOrderId(@Param("orderId") UUID orderId);
}
