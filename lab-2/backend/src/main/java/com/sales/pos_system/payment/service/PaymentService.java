package com.sales.pos_system.payment.service;

import com.sales.pos_system.payment.dto.*;
import com.sales.pos_system.payment.entity.*;

import java.util.UUID;

/**
 * Payment service interface for handling card payments via Stripe and gift card payments.
 */
public interface PaymentService {

    /**
     * Creates a Stripe PaymentIntent for card payment.
     * The client secret is used by the frontend to complete the payment flow.
     *
     * @param request contains orderId, amountCents, and payment method
     * @return PaymentIntentResponse with Stripe intent details
     */
    PaymentIntentResponse createPaymentIntent(PaymentIntentRequest request);

    /**
     * Records a gift card payment for an order.
     *
     * @param orderId the order ID
     * @param request contains gift card code and amount
     * @return PaymentResponse with payment details
     */
    PaymentResponse recordGiftCardPayment(UUID orderId, GiftCardPaymentRequest request);

    /**
     * Processes webhook events from Stripe.
     * Handles payment_intent.succeeded and payment_intent.payment_failed events.
     *
     * @param payload the webhook payload from Stripe
     * @param signature the Stripe signature header for verification
     */
    void processWebhook(String payload, String signature);

    /**
     * Retrieves payment details by payment ID.
     *
     * @param paymentId the payment ID
     * @return PaymentResponse with payment details
     */
    PaymentResponse getPaymentById(UUID paymentId);

    /**
     * Records a cash payment for an order.
     *
     * @param orderId the order ID
     * @param request contains the cash amount in cents
     * @return PaymentResponse with payment details
     */
    PaymentResponse recordCashPayment(UUID orderId, CashPaymentRequest request);
}
