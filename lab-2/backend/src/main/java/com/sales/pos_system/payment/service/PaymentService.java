package com.sales.pos_system.payment.service;

import com.sales.pos_system.payment.dto.*;

import java.util.UUID;

public interface PaymentService {

    // Create payment intent (for card payments via Stripe)
    PaymentIntentResponse createPaymentIntent(PaymentIntentRequest request);

    // Record a card payment
    PaymentResponse recordCashPayment(UUID orderId, CashPaymentRequest request);

    // Record a gift card payment
    PaymentResponse recordGiftCardPayment(UUID orderId, GiftCardPaymentRequest request);

    // Process webhook from payment provider (idempotent)
    void processWebhook(String payload, String signature);

    // Get payment details
    PaymentResponse getPaymentById(UUID paymentId);

    // Process refund
    RefundResponse processRefund(UUID paymentId, RefundRequest request);
}
