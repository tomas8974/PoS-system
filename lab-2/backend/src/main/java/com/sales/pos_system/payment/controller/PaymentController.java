package com.sales.pos_system.payment.controller;

import com.sales.pos_system.payment.dto.*;
import com.sales.pos_system.payment.entity.OrderPayment;
import com.sales.pos_system.payment.entity.Refund;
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
 * REST Controller for payment operations.
 * Handles card payments via Stripe and gift card payments.
 * 
 * Endpoints:
 * - POST /api/payments/intent - Create Stripe PaymentIntent
 * - POST /api/payments/gift-card/{orderId} - Record gift card payment
 * - POST /api/payments/webhook - Stripe webhook receiver
 * - GET /api/payments/{id} - Retrieve payment details
 */
@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
@Slf4j
public class PaymentController {

    private final PaymentService paymentService;

    /**
     * Creates a Stripe PaymentIntent for card payment processing.
     * The client receives the intent ID and client secret to complete payment on the frontend.
     *
     * @param request contains orderId, amountCents, and payment method
     * @return PaymentIntentResponse with Stripe intent details
     */
    @PostMapping("/intent")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<PaymentIntentResponse> createPaymentIntent(
            @Valid @RequestBody PaymentIntentRequest request) {
        log.info("Creating payment intent for order: {}", request.getOrderId());
        PaymentIntentResponse response = paymentService.createPaymentIntent(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * Records a gift card payment for an order.
     * The gift card code is validated and the amount is deducted from the card balance.
     *
     * @param orderId the order ID
     * @param request contains gift card code and amount
     * @return PaymentResponse with payment details
     */
    @PostMapping("/gift-card/{orderId}")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<PaymentResponse> recordGiftCardPayment(
            @PathVariable UUID orderId,
            @Valid @RequestBody GiftCardPaymentRequest request) {
        log.info("Recording gift card payment for order: {}", orderId);
        PaymentResponse response = paymentService.recordGiftCardPayment(orderId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    /**
     * Webhook endpoint for Stripe payment events.
     * Stripe sends payment_intent.succeeded and payment_intent.payment_failed events here.
     * This endpoint must be publicly accessible and have a valid HTTPS URL configured in Stripe.
     * No authentication required - Stripe signature is verified server-side.
     *
     * @param payload the Stripe webhook payload
     * @param signature the Stripe signature header for verification
     * @return 200 OK response
     */
    @PostMapping("/webhook")
    public ResponseEntity<Void> handleWebhook(
            @RequestBody String payload,
            @RequestHeader("Stripe-Signature") String signature) {
        log.info("Received Stripe webhook");
        paymentService.processWebhook(payload, signature);
        return ResponseEntity.ok().build();
    }

    /**
     * Retrieves payment details by payment ID.
     *
     * @param id the payment ID
     * @return PaymentResponse with payment details
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<PaymentResponse> getPaymentById(@PathVariable UUID id) {
        log.info("Retrieving payment details for payment ID: {}", id);
        PaymentResponse response = paymentService.getPaymentById(id);
        return ResponseEntity.ok(response);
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
