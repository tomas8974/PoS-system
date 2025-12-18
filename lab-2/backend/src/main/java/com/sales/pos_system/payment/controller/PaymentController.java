package com.sales.pos_system.payment.controller;

import com.sales.pos_system.payment.dto.*;
import com.sales.pos_system.payment.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

/**
 * Payment controller handling card and cash payments.
 *
 * Note: Gift card payments have been removed. Gift cards are now handled
 * as discounts via the PricingController (/api/pricing/gift-cards).
 */
@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
@Slf4j
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/initiate")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<PaymentIntentResponse> createPaymentIntent(
            @Valid
            @RequestBody
            PaymentIntentRequest request) {

        log.info("POST /api/payments/initiate - Creating payment intent for order: {}, amount: {} cents, method: {}",
                request.getOrderId(), request.getAmountCents(), request.getMethod());

        PaymentIntentResponse response = paymentService.createPaymentIntent(request);
        log.info("Payment intent created successfully for order: {}, intentId: {}",
                request.getOrderId(), response.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/webhook")
    public ResponseEntity<Void> handleWebhook(
            @RequestBody String payload,
            @RequestHeader("Stripe-Signature") String signature) {
        log.info("POST /api/payments/webhook - Received Stripe webhook, payload size: {} bytes",
                payload != null ? payload.length() : 0);
        paymentService.processWebhook(payload, signature);
        log.info("Stripe webhook processed successfully");
        return ResponseEntity.ok().build();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<PaymentResponse> getPaymentById(@PathVariable UUID id) {
        log.info("GET /api/payments/{} - Retrieving payment details", id);
        PaymentResponse response = paymentService.getPaymentById(id);
        log.debug("Retrieved payment: {}, status: {}, amount: {} cents",
                id, response.getStatus(), response.getAmountCents());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/cash/{orderId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<PaymentResponse> recordCashPayment(
            @PathVariable UUID orderId,
            @Valid @RequestBody CashPaymentRequest request) {
        log.info("POST /api/payments/cash/{} - Recording cash payment, amount: {} cents",
                orderId, request.getAmountCents());
        PaymentResponse response = paymentService.recordCashPayment(orderId, request);
        log.info("Cash payment recorded for order: {}, paymentId: {}", orderId, response.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/gift-card/{orderId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<PaymentResponse> recordGiftCardPayment(
            @PathVariable UUID orderId,
            @RequestParam UUID merchantId,
            @Valid @RequestBody GiftCardPaymentRequest request) {
        log.info("POST /api/payments/gift-card/{} - Recording gift card payment, code: {}, amount: {} cents",
                orderId, request.getGiftCardCode(), request.getAmountCents());
        PaymentResponse response = paymentService.recordGiftCardPayment(orderId, request, merchantId);
        log.info("Gift card payment recorded for order: {}, paymentId: {}", orderId, response.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/orders/{orderId}/balance")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<BalanceResponse> getOrderBalance(@PathVariable UUID orderId) {
        log.info("GET /api/payments/orders/{}/balance - Retrieving order balance", orderId);
        BalanceResponse response = paymentService.getOrderBalance(orderId);
        log.debug("Order {} balance: total={}, paid={}, remaining={}, status={}",
                orderId, response.getTotalCents(), response.getPaidCents(),
                response.getRemainingCents(), response.getPaymentStatus());
        return ResponseEntity.ok(response);
    }
}
