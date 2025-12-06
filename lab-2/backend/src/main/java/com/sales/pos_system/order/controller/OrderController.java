package com.sales.pos_system.order.controller;

import com.sales.pos_system.order.dto.*;
import com.sales.pos_system.order.entity.*;
import com.sales.pos_system.order.service.OrderService;
import com.sales.pos_system.pricing.dto.PricingResponse;
import com.sales.pos_system.pricing.service.PricingService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;
    private final PricingService pricingService;

    @PostMapping
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> createOrder(
            @RequestParam UUID merchantId,
            @RequestParam UUID userId,
            @Valid @RequestBody OrderCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(mapToOrderResponse(orderService.createOrder(merchantId, userId, request)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> getOrderById(@PathVariable UUID id) {
        return ResponseEntity.ok(mapToOrderResponse(orderService.getOrderById(id)));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<List<OrderResponse>> getOrdersByMerchant(@RequestParam UUID merchantId) {
        List<Order> orders = orderService.getOrdersByMerchant(merchantId);
        List<OrderResponse> responses = orders.stream()
            .map(this::mapToOrderResponse)
            .toList();
        return ResponseEntity.ok(responses);
    }

    @PostMapping("/{orderId}/lines")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> addLineToOrder(
            @PathVariable UUID orderId,
            @Valid @RequestBody OrderLineCreateRequest request) {
        return ResponseEntity.ok(mapToOrderResponse(orderService.addLineToOrder(orderId, request)));
    }

    @DeleteMapping("/{orderId}/lines/{lineId}")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> removeLineFromOrder(
            @PathVariable UUID orderId,
            @PathVariable UUID lineId) {
        return ResponseEntity.ok(mapToOrderResponse(orderService.removeLineFromOrder(orderId, lineId)));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> updateOrderStatus(
            @PathVariable UUID id,
            @Valid @RequestBody OrderStatusUpdateRequest request) {
        return ResponseEntity.ok(mapToOrderResponse(orderService.updateOrderStatus(id, request)));
    }

    @PostMapping("/{id}/close")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> closeOrder(@PathVariable UUID id) {
        return ResponseEntity.ok(mapToOrderResponse(orderService.closeOrder(id)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER')")
    public ResponseEntity<OrderResponse> cancelOrder(@PathVariable UUID id) {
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
