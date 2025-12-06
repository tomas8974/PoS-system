package com.sales.pos_system.payment.service;

import com.sales.pos_system.common.enums.PaymentMethod;
import com.sales.pos_system.common.enums.PaymentStatus;
import com.sales.pos_system.common.enums.PaymentTransactionStatus;
import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.order.entity.Order;
import com.sales.pos_system.order.repository.OrderRepository;
import com.sales.pos_system.payment.dto.*;
import com.sales.pos_system.payment.entity.OrderPayment;
import com.sales.pos_system.payment.repository.OrderPaymentRepository;
import com.sales.pos_system.payment.repository.RefundRepository;
import com.stripe.exception.SignatureVerificationException;
import com.stripe.model.Event;
import com.stripe.model.PaymentIntent;
import com.stripe.net.Webhook;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
@Slf4j
public class PaymentServiceImpl implements PaymentService {

    private final OrderPaymentRepository paymentRepository;
    private final RefundRepository refundRepository;
    private final OrderRepository orderRepository;

    @Value("${stripe.webhook.secret}")
    private String stripeWebhookSecret;

    @Value("${stripe.api.key}")
    private String stripeApiKey;

    @Override
    public PaymentIntentResponse createPaymentIntent(PaymentIntentRequest request) {
        Order order = orderRepository.findById(request.getOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order", request.getOrderId()));
        try {
            java.util.HashMap<String, String> metadata = new java.util.HashMap<>();
            metadata.put("orderId", request.getOrderId().toString());
            metadata.put("merchantId", order.getMerchant().getId().toString());

            com.stripe.model.PaymentIntent paymentIntent = com.stripe.model.PaymentIntent.create(
                    new com.stripe.param.PaymentIntentCreateParams.Builder()
                            .setAmount(request.getAmountCents().longValue())
                            .setCurrency("eur")
                            .putAllMetadata(metadata)
                            .build()
            );

            return PaymentIntentResponse.builder()
                    .id(paymentIntent.getId())
                    .clientSecret(paymentIntent.getClientSecret())
                    .status(paymentIntent.getStatus())
                    .build();
        } catch (com.stripe.exception.StripeException e) {
            log.error("Failed to create Stripe PaymentIntent for order {}: {}", request.getOrderId(), e.getMessage());
            throw new RuntimeException("Failed to create payment intent: " + e.getMessage());
        }
    }

    @Override
    public PaymentResponse recordCashPayment(UUID orderId, CashPaymentRequest request) {
        
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));

        // 2. Create OrderPayment with method=CASH
        OrderPayment payment = OrderPayment.builder()
                .order(order)
                .paymentMethod(PaymentMethod.CASH)
                .amountCents(request.getAmountCents())
                .status(PaymentTransactionStatus.CAPTURED)
                .build();

        OrderPayment savedPayment = paymentRepository.save(payment);
        order.getPayments().add(savedPayment);

        // 3. Update order payment status
        updateOrderPaymentStatus(order);
        orderRepository.save(order);

        log.info("Recorded cash payment of {} cents for order {}", request.getAmountCents(), orderId);

        return mapToPaymentResponse(savedPayment);
    }

    @Override
    public PaymentResponse recordGiftCardPayment(UUID orderId, GiftCardPaymentRequest request) {
        // TODO: Implement gift card payment
        // 1. Validate gift card code and balance
        // 2. Deduct from gift card
        // 3. Create OrderPayment
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public void processWebhook(String payload, String signature) {
        // 1. Verify webhook signature
        Event event;
        try {
            event = Webhook.constructEvent(payload, signature, stripeWebhookSecret);
        } catch (SignatureVerificationException e) {
            log.error("Invalid Stripe webhook signature");
            throw new RuntimeException("Invalid webhook signature");
        }

        // 2. Parse event type
        String eventType = event.getType();
        log.info("Processing Stripe webhook event: {}", eventType);

        // 3. Handle payment_intent.succeeded and other relevant events
        try {
            switch (eventType) {
                case "payment_intent.succeeded":
                    handlePaymentIntentSucceeded(event);
                    break;
                case "payment_intent.payment_failed":
                    handlePaymentIntentFailed(event);
                    break;
                case "charge.refunded":
                    handleChargeRefunded(event);
                    break;
                default:
                    log.debug("Unhandled Stripe event type: {}", eventType);
            }
        } catch (Exception e) {
            log.error("Error processing Stripe webhook event: {}", e.getMessage(), e);
        }
    }

    private void handlePaymentIntentSucceeded(Event event) throws IOException {
        PaymentIntent paymentIntent = (PaymentIntent) event.getDataObjectDeserializer()
                .getObject()
                .orElse(null);

        if (paymentIntent == null) {
            log.warn("Could not deserialize PaymentIntent from webhook event");
            return;
        }

        String orderId = paymentIntent.getMetadata().get("orderId");
        if (orderId == null) {
            log.warn("PaymentIntent {} missing orderId metadata", paymentIntent.getId());
            return;
        }

        // 4. Use idempotency - check if we already processed this payment intent
        var existingPayment = paymentRepository.findByGatewayRefId(paymentIntent.getId());
        if (existingPayment.isPresent()) {
            log.info("Payment for intent {} already processed, skipping", paymentIntent.getId());
            return;
        }

        try {
            UUID parsedOrderId = UUID.fromString(orderId);
            Order order = orderRepository.findById(parsedOrderId)
                    .orElseThrow(() -> new ResourceNotFoundException("Order", parsedOrderId));

            // Create OrderPayment with Stripe reference
            OrderPayment payment = OrderPayment.builder()
                    .order(order)
                    .paymentMethod(PaymentMethod.CARD)
                    .gatewayRefId(paymentIntent.getId())
                    .amountCents((int) (paymentIntent.getAmount() / 100))
                    .status(PaymentTransactionStatus.CAPTURED)
                    .build();

            OrderPayment savedPayment = paymentRepository.save(payment);
            order.getPayments().add(savedPayment);

            // Update order payment status
            updateOrderPaymentStatus(order);
            orderRepository.save(order);

            log.info("Successfully processed payment intent {} for order {}", paymentIntent.getId(), parsedOrderId);
        } catch (IllegalArgumentException e) {
            log.error("Invalid orderId format in PaymentIntent metadata: {}", orderId);
        }
    }

    private void handlePaymentIntentFailed(Event event) throws IOException {
        PaymentIntent paymentIntent = (PaymentIntent) event.getDataObjectDeserializer()
                .getObject()
                .orElse(null);

        if (paymentIntent == null) return;

        String orderId = paymentIntent.getMetadata().get("orderId");
        if (orderId == null) return;

        log.warn("Payment intent {} failed for order {}: {}", paymentIntent.getId(), orderId, paymentIntent.getLastPaymentError());
    }

    private void handleChargeRefunded(Event event) throws IOException {
        log.info("Processing charge refund webhook");
    }

    private void updateOrderPaymentStatus(Order order) {
        long totalPaidCents = order.getPayments().stream()
                .filter(p -> p.getStatus() == PaymentTransactionStatus.CAPTURED)
                .mapToLong(OrderPayment::getAmountCents)
                .sum();

        if (totalPaidCents > 0) {
            order.setPaymentStatus(PaymentStatus.PAID);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentResponse getPaymentById(UUID paymentId) {
        OrderPayment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment", paymentId));
        return mapToPaymentResponse(payment);
    }

    @Override
    public RefundResponse processRefund(UUID paymentId, RefundRequest request) {
        // TODO: Implement refund processing
        // 1. Validate payment exists and is captured
        // 2. Process refund via Stripe (if card)
        // 3. Create Refund record
        // 4. Optionally restock inventory
        throw new UnsupportedOperationException("Not yet implemented");
    }

    private PaymentResponse mapToPaymentResponse(OrderPayment payment) {
        return PaymentResponse.builder()
                .id(payment.getId())
                .orderId(payment.getOrder().getId())
                .paymentMethod(payment.getPaymentMethod())
                .amountCents(payment.getAmountCents())
                .status(payment.getStatus())
                .createdAt(payment.getCreatedAt())
                .build();
    }
}
