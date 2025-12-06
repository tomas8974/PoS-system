package com.sales.pos_system.payment.service;

import com.sales.pos_system.order.service.OrderService;
import com.sales.pos_system.payment.dto.*;
import com.sales.pos_system.payment.entity.*;
import com.sales.pos_system.payment.repository.OrderPaymentRepository;
import com.sales.pos_system.payment.repository.RefundRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class PaymentServiceImpl implements PaymentService {

    private final OrderPaymentRepository paymentRepository;
    private final RefundRepository refundRepository;
    //private final OrderService orderService;
    // private final StripeAdapter stripeAdapter; // TODO: Inject Stripe adapter

    @Override
    public PaymentIntentResponse createPaymentIntent(PaymentIntentRequest request) {
        // TODO: Implement Stripe PaymentIntent creation
        // 1. Validate order exists and is OPEN
        // 2. Create PaymentIntent via Stripe SDK
        // 3. Return client_secret to frontend
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public OrderPayment recordCashPayment(UUID orderId, CashPaymentRequest request) {
        // TODO: Implement cash payment recording
        // 1. Create OrderPayment with method=CASH
        // 2. Update order payment status
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public OrderPayment recordGiftCardPayment(UUID orderId, GiftCardPaymentRequest request) {
        // TODO: Implement gift card payment
        // 1. Validate gift card code and balance
        // 2. Deduct from gift card
        // 3. Create OrderPayment
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public void processWebhook(String payload, String signature) {
        // TODO: Implement idempotent webhook processing
        // 1. Verify webhook signature
        // 2. Parse event type
        // 3. Handle payment_intent.succeeded, etc.
        // 4. Use idempotency key to prevent duplicate processing
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    @Transactional(readOnly = true)
    public OrderPayment getPaymentById(UUID paymentId) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public Refund processRefund(UUID paymentId, RefundRequest request) {
        // TODO: Implement refund processing
        // 1. Validate payment exists and is captured
        // 2. Process refund via Stripe (if card)
        // 3. Create Refund record
        // 4. Optionally restock inventory
        throw new UnsupportedOperationException("Not yet implemented");
    }
}
