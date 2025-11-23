package com.sales.pos_system.order.controller;

import com.sales.pos_system.order.dto.*;
import com.sales.pos_system.order.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @PostMapping
    public ResponseEntity<OrderResponse> createOrder(
            @RequestParam UUID merchantId,
            @RequestParam UUID userId,
            @Valid @RequestBody OrderCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(orderService.createOrder(merchantId, userId, request));
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrderResponse> getOrderById(@PathVariable UUID id) {
        return ResponseEntity.ok(orderService.getOrderById(id));
    }

    @GetMapping
    public ResponseEntity<List<OrderResponse>> getOrdersByMerchant(@RequestParam UUID merchantId) {
        return ResponseEntity.ok(orderService.getOrdersByMerchant(merchantId));
    }

    @PostMapping("/{orderId}/lines")
    public ResponseEntity<OrderResponse> addLineToOrder(
            @PathVariable UUID orderId,
            @Valid @RequestBody OrderLineCreateRequest request) {
        return ResponseEntity.ok(orderService.addLineToOrder(orderId, request));
    }

    @DeleteMapping("/{orderId}/lines/{lineId}")
    public ResponseEntity<OrderResponse> removeLineFromOrder(
            @PathVariable UUID orderId,
            @PathVariable UUID lineId) {
        return ResponseEntity.ok(orderService.removeLineFromOrder(orderId, lineId));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<OrderResponse> updateOrderStatus(
            @PathVariable UUID id,
            @Valid @RequestBody OrderStatusUpdateRequest request) {
        return ResponseEntity.ok(orderService.updateOrderStatus(id, request));
    }

    @PostMapping("/{id}/close")
    public ResponseEntity<OrderResponse> closeOrder(@PathVariable UUID id) {
        return ResponseEntity.ok(orderService.closeOrder(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<OrderResponse> cancelOrder(@PathVariable UUID id) {
        return ResponseEntity.ok(orderService.cancelOrder(id));
    }
}
