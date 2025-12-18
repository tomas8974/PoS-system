package com.sales.pos_system.payment.service;

import com.sales.pos_system.payment.dto.*;

import java.util.UUID;

public interface PaymentService {

    PaymentIntentResponse createPaymentIntent(PaymentIntentRequest request);

    void processWebhook(String payload, String signature);

    PaymentResponse getPaymentById(UUID paymentId);

    PaymentResponse recordCashPayment(UUID orderId, CashPaymentRequest request);

    PaymentResponse recordGiftCardPayment(UUID orderId, GiftCardPaymentRequest request, UUID merchantId);

    /**
     * Gets the remaining balance for an order (total - paid).
     * Used for split payment UI to track progress.
     */
    BalanceResponse getOrderBalance(UUID orderId);
}
