package com.sales.pos_system.order.controller;

import com.sales.pos_system.order.dto.*;
import com.sales.pos_system.order.entity.*;
import com.sales.pos_system.order.mapper.OrderMapper;
import com.sales.pos_system.order.service.OrderService;
import com.sales.pos_system.payment.dto.InitiatePaymentRequest;
import com.sales.pos_system.payment.dto.PaymentIntentResponse;
import com.sales.pos_system.pricing.dto.ApplyTaxRequest;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
@Slf4j
public class OrderController {

    private final OrderService orderService;
    private final OrderMapper orderMapper;

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> createOrder(
            @RequestParam UUID merchantId,
            @RequestParam UUID userId,
            @Valid @RequestBody OrderCreateRequest request) {
        log.info("POST /api/orders - Creating order for merchant: {}, user: {}, items: {}",
                merchantId, userId, request.getItems() != null ? request.getItems().size() : 0);
        OrderResponse response = orderMapper.toResponse(orderService.createOrder(merchantId, userId, request));
        log.info("Order created successfully with ID: {}", response.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> getOrderById(@PathVariable UUID id) {
        log.info("GET /api/orders/{} - Retrieving order", id);
        OrderResponse response = orderMapper.toResponse(orderService.getOrderById(id));
        log.debug("Retrieved order with status: {}, paymentStatus: {}", response.getStatus(), response.getPaymentStatus());
        return ResponseEntity.ok(response);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<List<OrderResponse>> getOrdersByMerchant(@RequestParam UUID merchantId) {
        log.info("GET /api/orders - Retrieving orders for merchant: {}", merchantId);
        List<Order> orders = orderService.getOrdersByMerchant(merchantId);
        List<OrderResponse> responses = orderMapper.toResponseList(orders);
        log.info("Retrieved {} orders for merchant: {}", responses.size(), merchantId);
        return ResponseEntity.ok(responses);
    }

    @GetMapping("/paged")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<Page<OrderResponse>> findAllOrdersByMerchant(
            @RequestParam UUID merchantId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "false") boolean ascending
    ) {
        Sort sort = ascending ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);
        Page<Order> orders = orderService.findAllOrdersByMerchant(merchantId, pageable);
        Page<OrderResponse> responses = orders.map(orderMapper::toResponse);
        return ResponseEntity.ok(responses);
    }

    @PostMapping("/{merchantId}/{orderId}/lines")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> addLineToOrder(
            @PathVariable UUID orderId,
            @PathVariable UUID merchantId,
            @Valid @RequestBody OrderLineCreateRequest request) {
        log.info("POST /api/orders/{}/{}/lines - Adding line to order, productId: {}, serviceId: {}, qty: {}",
                merchantId, orderId, request.getProductId(), request.getServiceId(), request.getQuantity());
        OrderResponse response = orderMapper.toResponse(orderService.addLineToOrder(orderId, merchantId, request));
        log.info("Line added to order: {}, new line count: {}", orderId, response.getLines().size());
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{orderId}/lines/{lineId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> removeLineFromOrder(
            @PathVariable UUID orderId,
            @PathVariable UUID lineId) {
        log.info("DELETE /api/orders/{}/lines/{} - Removing line from order", orderId, lineId);
        OrderResponse response = orderMapper.toResponse(orderService.removeLineFromOrder(orderId, lineId));
        log.info("Line removed from order: {}, remaining lines: {}", orderId, response.getLines().size());
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> updateOrder(
            @PathVariable UUID id,
            @Valid @RequestBody OrderUpdateRequest request) {
        log.info("PATCH /api/orders/{} - Updating order with {} items", id,
                request.getItems() != null ? request.getItems().size() : 0);
        OrderResponse response = orderMapper.toResponse(orderService.updateOrder(id, request));
        log.info("Order {} updated successfully", id);
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> updateOrderStatus(
            @PathVariable UUID id,
            @Valid @RequestBody OrderStatusUpdateRequest request) {
        log.info("PATCH /api/orders/{}/status - Updating order status to: {}", id, request.getStatus());
        OrderResponse response = orderMapper.toResponse(orderService.updateOrderStatus(id, request));
        log.info("Order {} status updated to: {}", id, response.getStatus());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/close")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> closeOrder(@PathVariable UUID id) {
        log.info("POST /api/orders/{}/close - Closing order", id);
        OrderResponse response = orderMapper.toResponse(orderService.closeOrder(id));
        log.info("Order {} closed successfully at: {}", id, response.getClosedAt());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> cancelOrder(@PathVariable UUID id) {
        log.info("POST /api/orders/{} - Cancelling order", id);
        OrderResponse response = orderMapper.toResponse(orderService.cancelOrder(id));
        log.info("Order {} cancelled successfully", id);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/refund")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> refundOrder(@PathVariable UUID id) {
        log.info("POST /api/orders/{}/refund - Refunding order", id);
        OrderResponse response = orderMapper.toResponse(orderService.refundOrder(id));
        log.info("Order {} refunded successfully", id);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/active")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<Page<OrderResponse>> getActiveOrders(
            @RequestParam UUID merchantId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "false") boolean ascending) {
        log.info("GET /api/orders/active - Retrieving active (OPEN) orders for merchant: {}", merchantId);
        Sort sort = ascending ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);
        Page<Order> orders = orderService.getActiveOrders(merchantId, pageable);
        Page<OrderResponse> responses = orders.map(orderMapper::toResponse);
        log.info("Retrieved {} active orders for merchant: {}", responses.getTotalElements(), merchantId);
        return ResponseEntity.ok(responses);
    }

    @GetMapping("/history")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<Page<OrderResponse>> getOrderHistory(
            @RequestParam UUID merchantId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "closedAt") String sortBy,
            @RequestParam(defaultValue = "false") boolean ascending) {
        log.info("GET /api/orders/history - Retrieving order history for merchant: {}", merchantId);
        Sort sort = ascending ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);
        Page<Order> orders = orderService.getOrderHistory(merchantId, pageable);
        Page<OrderResponse> responses = orders.map(orderMapper::toResponse);
        log.info("Retrieved {} orders in history for merchant: {}", responses.getTotalElements(), merchantId);
        return ResponseEntity.ok(responses);
    }

    @PatchMapping("/{id}/tip")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> applyTip(
            @PathVariable UUID id,
            @Valid @RequestBody TipRequest request) {
        log.info("PATCH /api/orders/{}/tip - Applying tip: {} cents", id, request.getTipCents());
        OrderResponse response = orderMapper.toResponse(orderService.applyTip(id, request.getTipCents()));
        log.info("Tip applied to order: {}", id);
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/{id}/discount")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> applyDiscount(
            @PathVariable UUID id,
            @Valid @RequestBody DiscountRequest request) {
        log.info("PATCH /api/orders/{}/discount - Applying discount: {}", id, request.getDiscountId());
        OrderResponse response = orderMapper.toResponse(orderService.applyDiscount(id, request.getDiscountId()));
        log.info("Discount applied to order: {}", id);
        return ResponseEntity.ok(response);
    }

    // Tax endpoints
    @PostMapping("/{orderId}/taxes")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> applyTaxesToOrder(
            @PathVariable UUID orderId,
            @Valid @RequestBody ApplyTaxRequest request) {
        log.info("POST /api/orders/{}/taxes - Applying {} taxes", orderId, request.getTaxIds().size());
        OrderResponse response = orderMapper.toResponse(orderService.applyTaxesToOrder(orderId, request.getTaxIds()));
        log.info("Taxes applied to order: {}", orderId);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{orderId}/taxes/{taxId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> removeTaxFromOrder(
            @PathVariable UUID orderId,
            @PathVariable UUID taxId) {
        log.info("DELETE /api/orders/{}/taxes/{} - Removing tax from order", orderId, taxId);
        OrderResponse response = orderMapper.toResponse(orderService.removeTaxFromOrder(orderId, taxId));
        log.info("Tax removed from order: {}", orderId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{orderId}/lines/{lineId}/taxes")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> applyTaxesToLine(
            @PathVariable UUID orderId,
            @PathVariable UUID lineId,
            @Valid @RequestBody ApplyTaxRequest request) {
        log.info("POST /api/orders/{}/lines/{}/taxes - Applying {} taxes to line", orderId, lineId, request.getTaxIds().size());
        OrderResponse response = orderMapper.toResponse(orderService.applyTaxesToLine(orderId, lineId, request.getTaxIds()));
        log.info("Taxes applied to order line: {}", lineId);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{orderId}/lines/{lineId}/taxes/{taxId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> removeTaxFromLine(
            @PathVariable UUID orderId,
            @PathVariable UUID lineId,
            @PathVariable UUID taxId) {
        log.info("DELETE /api/orders/{}/lines/{}/taxes/{} - Removing tax from line", orderId, lineId, taxId);
        OrderResponse response = orderMapper.toResponse(orderService.removeTaxFromLine(orderId, lineId, taxId));
        log.info("Tax removed from order line: {}", lineId);
        return ResponseEntity.ok(response);
    }

    // Fee endpoints
    @PostMapping("/{orderId}/fees")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> applyFeesToOrder(
            @PathVariable UUID orderId,
            @Valid @RequestBody ApplyFeeRequest request) {
        log.info("POST /api/orders/{}/fees - Applying {} fees", orderId, request.getFeeIds().size());
        OrderResponse response = orderMapper.toResponse(orderService.applyFeesToOrder(orderId, request.getFeeIds()));
        log.info("Fees applied to order: {}", orderId);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{orderId}/fees/{feeId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<OrderResponse> removeFeeFromOrder(
            @PathVariable UUID orderId,
            @PathVariable UUID feeId) {
        log.info("DELETE /api/orders/{}/fees/{} - Removing fee from order", orderId, feeId);
        OrderResponse response = orderMapper.toResponse(orderService.removeFeeFromOrder(orderId, feeId));
        log.info("Fee removed from order: {}", orderId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{orderId}/payment")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<PaymentIntentResponse> initiatePayment(
            @PathVariable UUID orderId,
            @Valid @RequestBody InitiatePaymentRequest request) {
        log.info("POST /api/orders/{}/payment - Initiating payment, method: {}", orderId, request.getMethod());
        PaymentIntentResponse response = orderService.initiatePayment(orderId, request);
        log.info("Payment initiated for order: {}, clientSecret generated", orderId);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
