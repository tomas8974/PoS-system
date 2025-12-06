package com.sales.pos_system.order.service;

import com.sales.pos_system.order.dto.*;

import java.util.List;
import java.util.UUID;

public interface OrderService {

    OrderResponse createOrder(UUID merchantId, UUID userId, OrderCreateRequest request);

    OrderResponse getOrderById(UUID id);

    List<OrderResponse> getOrdersByMerchant(UUID merchantId);

    OrderResponse addLineToOrder(UUID orderId, OrderLineCreateRequest request);

    OrderResponse removeLineFromOrder(UUID orderId, UUID lineId);

    OrderResponse updateOrderStatus(UUID orderId, OrderStatusUpdateRequest request);

    OrderResponse closeOrder(UUID orderId);

    OrderResponse cancelOrder(UUID orderId);

    //void recordPayment(UUID orderId, UUID paymentId, int amountCents);
}
