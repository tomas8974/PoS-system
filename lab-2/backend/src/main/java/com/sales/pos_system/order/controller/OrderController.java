package com.sales.pos_system.order.controller;

import com.sales.pos_system.order.dto.*;
import com.sales.pos_system.order.entity.*;
import com.sales.pos_system.order.service.OrderService;
import com.sales.pos_system.pricing.dto.PricingResponse;
import com.sales.pos_system.pricing.service.PricingService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * REST Controller for order operations.
 * Handles order lifecycle management and integrates with payment system.
 * All endpoints require authentication with OWNER, MANAGER, or EMPLOYEE role.
 * 
 * Endpoints:
 * - POST /api/orders - Create new order
 * - GET /api/orders/{id} - Get order by ID
 * - GET /api/orders - Get orders by merchant
 * - POST /api/orders/{orderId}/lines - Add line to order
 * - DELETE /api/orders/{orderId}/lines/{lineId} - Remove line from order
 * - PATCH /api/orders/{id} - Update order status
 * - POST /api/orders/{id}/close - Close/finalize order
 * - DELETE /api/orders/{id} - Cancel order
 */
@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
@Slf4j
public class OrderController {

    private final OrderService orderService;
    private final PricingService pricingService;

    /**
     * Creates a new order for a merchant.
     *
     * @param merchantId the merchant ID
     * @param userId the user creating the order
     * @param request order details
     * @return created OrderResponse
     */
    @PostMapping
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> createOrder(
            @RequestParam UUID merchantId,
            @RequestParam UUID userId,
            @Valid @RequestBody OrderCreateRequest request) {
        log.info("Creating order for merchant: {}, user: {}", merchantId, userId);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(mapToOrderResponse(orderService.createOrder(merchantId, userId, request)));
    }

    /**
     * Retrieves an order by ID.
     *
     * @param id the order ID
     * @return OrderResponse with order details
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> getOrderById(@PathVariable UUID id) {
        log.info("Retrieving order: {}", id);
        return ResponseEntity.ok(mapToOrderResponse(orderService.getOrderById(id)));
    }
    /**
     * Retrieves all orders for a specific merchant.
     *
     * @param merchantId the merchant ID
     * @return list of OrderResponse objects
     */
    @GetMapping
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<List<OrderResponse>> getOrdersByMerchant(@RequestParam UUID merchantId) {
        List<Order> orders = orderService.getOrdersByMerchant(merchantId);
        List<OrderResponse> responses = orders.stream()
            .map(this::mapToOrderResponse)
            .toList();

        log.info("Retrieving orders for merchant: {}", merchantId);
        return ResponseEntity.ok(responses);
    }

    /**
     * Adds a line item to an open order.
     *
     * @param orderId the order ID
     * @param request line item details
     * @return updated OrderResponse
     */
    @PostMapping("/{orderId}/lines")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> addLineToOrder(
            @PathVariable UUID orderId,
            @Valid @RequestBody OrderLineCreateRequest request) {
        log.info("Adding line to order: {}", orderId);
        return ResponseEntity.ok(mapToOrderResponse(orderService.addLineToOrder(orderId, request)));
    }

    /**
     * Removes a line item from an order.
     *
     * @param orderId the order ID
     * @param lineId the line ID to remove
     * @return updated OrderResponse
     */
    @DeleteMapping("/{orderId}/lines/{lineId}")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> removeLineFromOrder(
            @PathVariable UUID orderId,
            @PathVariable UUID lineId) {
        log.info("Removing line: {} from order: {}", lineId, orderId);
        return ResponseEntity.ok(mapToOrderResponse(orderService.removeLineFromOrder(orderId, lineId)));
    }

    /**
     * Updates the order status.
     *
     * @param id the order ID
     * @param request new status
     * @return updated OrderResponse
     */
    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> updateOrderStatus(
            @PathVariable UUID id,
            @Valid @RequestBody OrderStatusUpdateRequest request) {
        log.info("Updating order: {} status to: {}", id, request.getStatus());
        return ResponseEntity.ok(mapToOrderResponse(orderService.updateOrderStatus(id, request)));
    }

    /**
     * Closes/finalizes an order.
     * Order must be fully paid before closing.
     *
     * @param id the order ID
     * @return updated OrderResponse
     */
    @PostMapping("/{id}/close")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> closeOrder(@PathVariable UUID id) {
        log.info("Closing order: {}", id);
        return ResponseEntity.ok(mapToOrderResponse(orderService.closeOrder(id)));
    }

    /**
     * Cancels an order.
     * Releases inventory if applicable.
     *
     * @param id the order ID
     * @return updated OrderResponse
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER')")
    public ResponseEntity<OrderResponse> cancelOrder(@PathVariable UUID id) {
        log.info("Cancelling order: {}", id);
        return ResponseEntity.ok(mapToOrderResponse(orderService.cancelOrder(id)));
    }

    private OrderResponse mapToOrderResponse(Order order) {
        List<OrderLineResponse> lineResponses = convertOrderLinesToLineResponse(order.getLines());
        PricingResponse total = pricingService.computeTotals(order.getMerchant().getId(), order.getLines());

        return OrderResponse.builder()
            .id(order.getId())
            .merchantId(order.getMerchant().getId())
            .createdById(order.getCreatedBy().getId())
            .status(order.getStatus())
            .lines(lineResponses)
            .paymentStatus(order.getPaymentStatus())
            .totalCents(total.getTotalCents())
            .createdAt(order.getCreatedAt())
            .closedAt(order.getClosedAt())
            .build();
    }

    private List<OrderLineResponse> convertOrderLinesToLineResponse(List<OrderLine> items){
        List<OrderLineResponse> lineResponses = new ArrayList<>();
        for (OrderLine line : items){
            OrderLineResponse lineResponse = mapToOrderLineResponse(line);
            lineResponses.add(lineResponse);
        }
        return lineResponses;
    }

    private OrderLineResponse mapToOrderLineResponse(OrderLine line){
        return OrderLineResponse.builder()
        .id(line.getId())
        .productId(line.getProduct() != null ? line.getProduct().getId() : null)
        .serviceId(line.getService() != null ? line.getService().getId() : null)
        .employeeId(line.getEmployee() != null ? line.getEmployee().getId() : null)
        .itemName(resolveItemName(line))
        .quantity(line.getQuantity())
        .unitPriceCents(line.getUnitPriceCents())
        .lineTotalCents(line.getLineTotalCents())
        .build();
    }

    private String resolveItemName(OrderLine line) {
        if (line.getProduct() != null) return line.getProduct().getName();
        if (line.getService() != null) return line.getService().getName();
        return "";
    }
}
