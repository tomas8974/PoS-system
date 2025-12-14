package com.sales.pos_system.order.service;

import com.sales.pos_system.order.dto.*;
import com.sales.pos_system.order.entity.*;
import com.sales.pos_system.payment.dto.InitiatePaymentRequest;
import com.sales.pos_system.payment.dto.PaymentIntentResponse;

import java.util.List;
import java.util.UUID;

public interface OrderService {

    Order createOrder(UUID merchantId, UUID userId, OrderCreateRequest request);

    Order getOrderById(UUID id);

    List<Order> getOrdersByMerchant(UUID merchantId);

    Order addLineToOrder(UUID orderId, UUID merchantId, OrderLineCreateRequest request);

    Order removeLineFromOrder(UUID orderId, UUID lineId);

    Order updateOrderStatus(UUID orderId, OrderStatusUpdateRequest request);

    Order closeOrder(UUID orderId);

    Order cancelOrder(UUID orderId);

    void recordPayment(UUID orderId, UUID paymentId, int amountCents);

    PaymentIntentResponse initiatePayment(UUID orderId, InitiatePaymentRequest request);
}
