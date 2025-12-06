package com.sales.pos_system.payment.controller;

import com.sales.pos_system.payment.dto.*;
import com.sales.pos_system.payment.entity.OrderPayment;
import com.sales.pos_system.payment.entity.Refund;
import com.sales.pos_system.payment.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/intent")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<PaymentIntentResponse> createPaymentIntent(
            @Valid @RequestBody PaymentIntentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(paymentService.createPaymentIntent(request));
    }

    @PostMapping("/cash/{orderId}")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<PaymentResponse> recordCashPayment(
            @PathVariable UUID orderId,
            @Valid @RequestBody CashPaymentRequest request) {
        return ResponseEntity.ok(mapToPaymentResponse(paymentService.recordCashPayment(orderId, request)));
    }

    @PostMapping("/gift-card/{orderId}")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<PaymentResponse> recordGiftCardPayment(
            @PathVariable UUID orderId,
            @Valid @RequestBody GiftCardPaymentRequest request) {
        return ResponseEntity.ok(mapToPaymentResponse(paymentService.recordGiftCardPayment(orderId, request)));
    }

    @PostMapping("/webhook")
    public ResponseEntity<Void> handleWebhook(
            @RequestBody String payload,
            @RequestHeader("Stripe-Signature") String signature) {
        paymentService.processWebhook(payload, signature);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<PaymentResponse> getPaymentById(@PathVariable UUID id) {
        return ResponseEntity.ok(mapToPaymentResponse(paymentService.getPaymentById(id)));
    }

    @PostMapping("/{paymentId}/refund")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER')")
    public ResponseEntity<RefundResponse> processRefund(
            @PathVariable UUID paymentId,
            @Valid @RequestBody RefundRequest request) {
        return ResponseEntity.ok(mapToRefundResponse(paymentService.processRefund(paymentId, request)));
    }

    private RefundResponse mapToRefundResponse(Refund refund){
        return RefundResponse.builder()
            .id(refund.getId())
            .orderId(refund.getOrder().getId())
            .paymentId(refund.getOrderPayment().getId())
            .amountCents(refund.getAmountCents())
            .reason(refund.getReason())
            .createdAt(refund.getCreatedAt())
            .build();
    }

    private PaymentResponse mapToPaymentResponse(OrderPayment orderPayment){
        return PaymentResponse.builder()
            .id(orderPayment.getId())
            .orderId(orderPayment.getOrder().getId())
            .paymentMethod(orderPayment.getPaymentMethod())
            .amountCents(orderPayment.getAmountCents())
            .status(orderPayment.getStatus())
            .createdAt(orderPayment.getCreatedAt())
            .build();
        }
}
