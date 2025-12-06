package com.sales.pos_system.order.controller;

import com.sales.pos_system.order.dto.*;
import com.sales.pos_system.order.entity.*;
import com.sales.pos_system.order.service.OrderService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @PostMapping
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> createOrder(
            @RequestParam UUID merchantId,
            @RequestParam UUID userId,
            @Valid @RequestBody OrderCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(mapToResponse(orderService.createOrder(merchantId, userId, request)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> getOrderById(@PathVariable UUID id) {
        return ResponseEntity.ok(mapToResponse(orderService.getOrderById(id)));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<List<OrderResponse>> getOrdersByMerchant(@RequestParam UUID merchantId) {
        List<Order> orders = orderService.getOrdersByMerchant(merchantId);
        List<OrderResponse> responses = orders.stream()
            .map(this::mapToResponse)
            .toList();
        return ResponseEntity.ok(responses);
    }

    @PostMapping("/{orderId}/lines")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> addLineToOrder(
            @PathVariable UUID orderId,
            @Valid @RequestBody OrderLineCreateRequest request) {
        return ResponseEntity.ok(mapToResponse(orderService.addLineToOrder(orderId, request)));
    }

    @DeleteMapping("/{orderId}/lines/{lineId}")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> removeLineFromOrder(
            @PathVariable UUID orderId,
            @PathVariable UUID lineId) {
        return ResponseEntity.ok(mapToResponse(orderService.removeLineFromOrder(orderId, lineId)));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> updateOrderStatus(
            @PathVariable UUID id,
            @Valid @RequestBody OrderStatusUpdateRequest request) {
        return ResponseEntity.ok(mapToResponse(orderService.updateOrderStatus(id, request)));
    }

    @PostMapping("/{id}/close")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> closeOrder(@PathVariable UUID id) {
        return ResponseEntity.ok(mapToResponse(orderService.closeOrder(id)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER')")
    public ResponseEntity<OrderResponse> cancelOrder(@PathVariable UUID id) {
        return ResponseEntity.ok(mapToResponse(orderService.cancelOrder(id)));
    }

    private OrderResponse mapToResponse(Order order) {
        // TODO: Implement proper mapping
        return OrderResponse.builder()
            .id(order.getId())
            .status(order.getStatus())
            .paymentStatus(order.getPaymentStatus())
            .createdAt(order.getCreatedAt())
            .build();
    }
}
