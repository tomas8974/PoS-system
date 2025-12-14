package com.sales.pos_system.payment.service;

import com.sales.pos_system.payment.dto.*;
import com.sales.pos_system.payment.entity.*;

import java.util.UUID;

public interface PaymentService {

    PaymentIntentResponse createPaymentIntent(PaymentIntentRequest request);

    PaymentResponse recordGiftCardPayment(UUID orderId, GiftCardPaymentRequest request);

    void processWebhook(String payload, String signature);

    PaymentResponse getPaymentById(UUID paymentId);

    PaymentResponse recordCashPayment(UUID orderId, CashPaymentRequest request);
}
