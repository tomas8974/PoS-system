package com.sales.pos_system.payment.controller;

import com.sales.pos_system.payment.dto.*;
import com.sales.pos_system.payment.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/intent")
    public ResponseEntity<PaymentIntentResponse> createPaymentIntent(
            @Valid @RequestBody PaymentIntentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(paymentService.createPaymentIntent(request));
    }

    @PostMapping("/cash/{orderId}")
    public ResponseEntity<PaymentResponse> recordCashPayment(
            @PathVariable UUID orderId,
            @Valid @RequestBody CashPaymentRequest request) {
        return ResponseEntity.ok(paymentService.recordCashPayment(orderId, request));
    }

    @PostMapping("/gift-card/{orderId}")
    public ResponseEntity<PaymentResponse> recordGiftCardPayment(
            @PathVariable UUID orderId,
            @Valid @RequestBody GiftCardPaymentRequest request) {
        return ResponseEntity.ok(paymentService.recordGiftCardPayment(orderId, request));
    }

    @PostMapping("/webhook")
    public ResponseEntity<Void> handleWebhook(
            @RequestBody String payload,
            @RequestHeader("Stripe-Signature") String signature) {
        paymentService.processWebhook(payload, signature);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/{id}")
    public ResponseEntity<PaymentResponse> getPaymentById(@PathVariable UUID id) {
        return ResponseEntity.ok(paymentService.getPaymentById(id));
    }

    @PostMapping("/{paymentId}/refund")
    public ResponseEntity<RefundResponse> processRefund(
            @PathVariable UUID paymentId,
            @Valid @RequestBody RefundRequest request) {
        return ResponseEntity.ok(paymentService.processRefund(paymentId, request));
    }
}
