package com.sales.pos_system.order.service;

import com.sales.pos_system.catalog.service.CatalogService;
import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.inventory.service.InventoryService;
import com.sales.pos_system.merchant.service.MerchantService;
import com.sales.pos_system.order.dto.*;
import com.sales.pos_system.order.entity.*;
import com.sales.pos_system.order.repository.OrderRepository;
import com.sales.pos_system.pricing.service.PricingService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class OrderServiceImpl implements OrderService {

    private final OrderRepository orderRepository;
    private final CatalogService catalogService;
    private final PricingService pricingService;
    private final InventoryService inventoryService;
    private final MerchantService merchantService;

    @Override
    public Order createOrder(UUID merchantId, UUID userId, OrderCreateRequest request) {
        // TODO: Implement order creation
        // 1. Validate merchant and user
        // 2. Resolve items via CatalogService
        // 3. Check inventory if enabled via MerchantService
        // 4. Reserve stock via InventoryService
        // 5. Calculate totals via PricingService
        // 6. Persist order and return response
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    @Transactional(readOnly = true)
    public Order getOrderById(UUID id) {
        Order order = orderRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Order", id));
        return order;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Order> getOrdersByMerchant(UUID merchantId) {
        return orderRepository.findByMerchantId(merchantId).stream()
            .toList();
    }

    @Override
    public Order addLineToOrder(UUID orderId, OrderLineCreateRequest request) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public Order removeLineFromOrder(UUID orderId, UUID lineId) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public Order updateOrderStatus(UUID orderId, OrderStatusUpdateRequest request) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public Order closeOrder(UUID orderId) {
        // TODO: Implement
        // 1. Verify payment is complete
        // 2. Commit inventory reservations
        // 3. Update status to CLOSED
        // 4. Set closedAt timestamp
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public Order cancelOrder(UUID orderId) {
        // TODO: Implement
        // 1. Release inventory reservations
        // 2. Update status to CANCELLED
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public void recordPayment(UUID orderId, UUID paymentId, int amountCents) {
        // TODO: Implement
        // Update payment_status based on total paid vs order total
        throw new UnsupportedOperationException("Not yet implemented");
    }
}
