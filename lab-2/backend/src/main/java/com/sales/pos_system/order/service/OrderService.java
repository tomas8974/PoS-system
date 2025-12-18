package com.sales.pos_system.order.service;

import com.sales.pos_system.order.dto.*;
import com.sales.pos_system.order.entity.*;
import com.sales.pos_system.payment.dto.InitiatePaymentRequest;
import com.sales.pos_system.payment.dto.PaymentIntentResponse;

import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface OrderService {

    Order createOrder(UUID merchantId, UUID userId, OrderCreateRequest request);

    Order getOrderById(UUID id);

    List<Order> getOrdersByMerchant(UUID merchantId);

    Page<Order> findAllOrdersByMerchant(UUID merchantId, Pageable pageable);

    Order addLineToOrder(UUID orderId, UUID merchantId, OrderLineCreateRequest request);

    Order removeLineFromOrder(UUID orderId, UUID lineId);

    Order updateOrder(UUID orderId, OrderUpdateRequest request);

    Order updateOrderStatus(UUID orderId, OrderStatusUpdateRequest request);

    Order closeOrder(UUID orderId);

    Order cancelOrder(UUID orderId);

    void recordPayment(UUID orderId, UUID paymentId, int amountCents);

    Order applyTip(UUID orderId, Integer tipCents);

    Order applyDiscount(UUID orderId, UUID discountId);

    // Tax application
    Order applyTaxesToOrder(UUID orderId, List<UUID> taxIds);

    Order removeTaxFromOrder(UUID orderId, UUID taxId);

    Order applyTaxesToLine(UUID orderId, UUID lineId, List<UUID> taxIds);

    Order removeTaxFromLine(UUID orderId, UUID lineId, UUID taxId);

    // Fee application
    Order applyFeesToOrder(UUID orderId, List<UUID> feeIds);

    Order removeFeeFromOrder(UUID orderId, UUID feeId);

    Page<Order> getActiveOrders(UUID merchantId, Pageable pageable);

    Page<Order> getOrderHistory(UUID merchantId, Pageable pageable);

    Order refundOrder(UUID orderId);

    PaymentIntentResponse initiatePayment(UUID orderId, InitiatePaymentRequest request);
}
