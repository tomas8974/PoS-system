package com.sales.pos_system.payment.service;

import com.sales.pos_system.payment.dto.*;
import com.sales.pos_system.payment.entity.*;

import java.util.UUID;

public interface PaymentService {

    // Create payment intent (for card payments via Stripe)
    PaymentIntentResponse createPaymentIntent(PaymentIntentRequest request);

    // Record a cash payment
    OrderPayment recordCashPayment(UUID orderId, CashPaymentRequest request);

    // Record a gift card payment
    OrderPayment recordGiftCardPayment(UUID orderId, GiftCardPaymentRequest request);

    // Process webhook from payment provider (idempotent)
    void processWebhook(String payload, String signature);

    // Get payment details
    OrderPayment getPaymentById(UUID paymentId);

    // Process refund
    Refund processRefund(UUID paymentId, RefundRequest request);
}
