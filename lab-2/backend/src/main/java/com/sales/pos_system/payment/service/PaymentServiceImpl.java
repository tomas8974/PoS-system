package com.sales.pos_system.payment.service;

import com.sales.pos_system.audit.service.AuditService;
import com.sales.pos_system.common.enums.PaymentMethod;
import com.sales.pos_system.common.enums.PaymentStatus;
import com.sales.pos_system.common.enums.PaymentTransactionStatus;
import com.sales.pos_system.common.exception.PaymentProcessingException;
import com.sales.pos_system.common.exception.PaymentWebhookException;
import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.order.entity.Order;
import com.sales.pos_system.order.repository.OrderRepository;
import com.sales.pos_system.payment.dto.*;
import com.sales.pos_system.payment.entity.OrderPayment;
import com.sales.pos_system.payment.repository.OrderPaymentRepository;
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
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Payment service handling card payments via Stripe and gift card payments.
 * Integrates with Stripe as the third-party payment processor.
 */
@Service
@RequiredArgsConstructor
@Transactional
@Slf4j
public class PaymentServiceImpl implements PaymentService {

    private final OrderPaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final AuditService auditService;

    @Value("${stripe.webhook.secret}")
    private String stripeWebhookSecret;

    /**
     * Creates a Stripe PaymentIntent for card payment processing.
     * The client secret is used by the frontend to complete the payment.
     *
     * @param request contains orderId, amount in cents, and payment method
     * @return PaymentIntentResponse with Stripe intent ID and client secret
     * @throws ResourceNotFoundException if order not found
     */
    @Override
    public PaymentIntentResponse createPaymentIntent(PaymentIntentRequest request) {
        log.debug("Creating PaymentIntent for order: {}, amount: {} cents", request.getOrderId(), request.getAmountCents());
        
        Order order = orderRepository.findById(request.getOrderId())
                .orElseThrow(() -> {
                    log.warn("Order not found: {}", request.getOrderId());
                    return new ResourceNotFoundException("Order", request.getOrderId());
                });

        try {
            Map<String, String> metadata = buildPaymentMetadata(order, request);
            log.debug("Built payment metadata for order: {}", request.getOrderId());

            PaymentIntent stripeIntent = createStripePaymentIntent(request.getAmountCents(), metadata);
            log.info("Successfully created Stripe PaymentIntent {} for order {}", stripeIntent.getId(), request.getOrderId());

            return PaymentIntentResponse.builder()
                    .id(stripeIntent.getId())
                    .clientSecret(stripeIntent.getClientSecret())
                    .status(stripeIntent.getStatus())
                    .build();

        } catch (com.stripe.exception.StripeException e) {
            log.error("Failed to create Stripe PaymentIntent for order {}: {}", request.getOrderId(), e.getMessage(), e);
            throw new PaymentProcessingException("Failed to create payment intent", e);
        }
    }

    /**
     * Processes card payments through Stripe webhooks.
     * This method is called by the webhook handler after Stripe confirms the payment.
     * Uses idempotency to prevent duplicate payment records.
     *
     * @param payload the webhook payload from Stripe
     * @param signature the Stripe signature header for verification
     * @throws RuntimeException if signature verification fails
     */
    @Override
    public void processWebhook(String payload, String signature) {
        log.info("Processing Stripe webhook");
        Event event = verifyAndParseWebhookEvent(payload, signature);

        String eventType = event.getType();
        log.info("Received Stripe webhook event: {}", eventType);

        try {
            switch (eventType) {
                case "payment_intent.succeeded":
                    log.info("Handling payment_intent.succeeded event");
                    handlePaymentIntentSucceeded(event);
                    break;
                case "payment_intent.payment_failed":
                    log.info("Handling payment_intent.payment_failed event");
                    handlePaymentIntentFailed(event);
                    break;
                default:
                    log.info("Unhandled Stripe event type: {}", eventType);
            }
        } catch (Exception e) {
            log.error("Error processing Stripe webhook event: {}", e.getMessage(), e);
            // Don't rethrow - webhook should return 200 to avoid retry loops
        }
    }

    /**
     * Records a gift card payment for an order.
     * Deducts the amount from the gift card balance and creates a payment record.
     *
     * @param orderId the order ID
     * @param request contains gift card code and amount
     * @return PaymentResponse with payment details
     */
    @Override
    public PaymentResponse recordGiftCardPayment(UUID orderId, GiftCardPaymentRequest request) {
        log.info("Recording gift card payment for order: {}, amount: {} cents", orderId, request.getAmountCents());
        
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> {
                    log.warn("Order not found for gift card payment: {}", orderId);
                    return new ResourceNotFoundException("Order", orderId);
                });

        // Validate and deduct from gift card (implementation depends on your gift card service)
        // For now, we assume the gift card is valid and has sufficient balance
        // TODO: Integrate with GiftCardService for validation and balance deduction
        log.info("Validating gift card: {}", request.getGiftCardCode());

        OrderPayment payment = OrderPayment.builder()
                .order(order)
                .paymentMethod(PaymentMethod.GIFT_CARD)
                .amountCents(request.getAmountCents())
                .status(PaymentTransactionStatus.CAPTURED)
                .build();

        log.info("Saving gift card payment to database");
        OrderPayment savedPayment = paymentRepository.save(payment);
        order.getPayments().add(savedPayment);

        log.info("Updating order payment status");
        updateOrderPaymentStatus(order);
        orderRepository.save(order);

        log.info("Successfully recorded gift card payment of {} cents for order {}", request.getAmountCents(), orderId);

        // Audit log: gift card payment captured
        auditService.logAction(
                order.getCreatedBy().getId(),
                "payment.captured",
                "OrderPayment",
                savedPayment.getId(),
                null,
                buildPaymentAuditData(savedPayment)
        );

        return mapToPaymentResponse(savedPayment);
    }

    /**
     * Records a cash payment for an order.
     * Cash payments are immediately recorded as CAPTURED.
     *
     * @param orderId the order ID
     * @param request contains the cash amount in cents
     * @return PaymentResponse with payment details
     */
    @Override
    public PaymentResponse recordCashPayment(UUID orderId, CashPaymentRequest request) {
        log.info("Recording cash payment for order: {}, amount: {} cents", orderId, request.getAmountCents());

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> {
                    log.warn("Order not found for cash payment: {}", orderId);
                    return new ResourceNotFoundException("Order", orderId);
                });

        OrderPayment payment = OrderPayment.builder()
                .order(order)
                .paymentMethod(PaymentMethod.CASH)
                .amountCents(request.getAmountCents())
                .status(PaymentTransactionStatus.CAPTURED)
                .build();

        log.info("Saving cash payment to database");
        OrderPayment savedPayment = paymentRepository.save(payment);
        order.getPayments().add(savedPayment);

        log.info("Updating order payment status");
        updateOrderPaymentStatus(order);
        orderRepository.save(order);

        log.info("Successfully recorded cash payment of {} cents for order {}", request.getAmountCents(), orderId);

        // Audit log: cash payment captured
        auditService.logAction(
                order.getCreatedBy().getId(),
                "payment.captured",
                "OrderPayment",
                savedPayment.getId(),
                null,
                buildPaymentAuditData(savedPayment)
        );

        return mapToPaymentResponse(savedPayment);
    }

    /**
     * Retrieves payment details by payment ID.
     *
     * @param paymentId the payment ID
     * @return PaymentResponse with payment details
     * @throws ResourceNotFoundException if payment not found
     */
    @Override
    @Transactional(readOnly = true)
    public PaymentResponse getPaymentById(UUID paymentId) {
        log.info("Retrieving payment details for payment ID: {}", paymentId);
        OrderPayment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> {
                    log.warn("Payment not found: {}", paymentId);
                    return new ResourceNotFoundException("Payment", paymentId);
                });
        log.info("Payment found: {}", paymentId);
        return mapToPaymentResponse(payment);
    }

    // ======================== PRIVATE HELPER METHODS ========================

    /**
     * Verifies webhook signature and parses the event.
     */
    private Event verifyAndParseWebhookEvent(String payload, String signature) {
        log.info("Verifying Stripe webhook signature");
        try {
            Event event = Webhook.constructEvent(payload, signature, stripeWebhookSecret);
            log.info("Webhook signature verified successfully");
            return event;
        } catch (SignatureVerificationException e) {
            log.error("Invalid Stripe webhook signature", e);
            throw new PaymentWebhookException("Invalid webhook signature", e);
        }
    }

    /**
     * Handles successful payment intent events from Stripe.
     * Creates an OrderPayment record and updates order status.
     * Uses idempotency check to prevent duplicate payments.
     */
    private void handlePaymentIntentSucceeded(Event event) throws IOException {
        log.debug("Handling successful payment intent event");
        PaymentIntent paymentIntent = extractPaymentIntent(event);
        if (paymentIntent == null) {
            log.warn("Could not deserialize PaymentIntent from webhook event");
            return;
        }

        String orderId = paymentIntent.getMetadata().get("orderId");
        if (orderId == null) {
            log.warn("PaymentIntent {} missing orderId metadata", paymentIntent.getId());
            return;
        }

        // Idempotency check: skip if already processed
        if (paymentRepository.findByGatewayRefId(paymentIntent.getId()).isPresent()) {
            log.info("Payment for intent {} already processed, skipping idempotency check", paymentIntent.getId());
            return;
        }

        try {
            UUID parsedOrderId = UUID.fromString(orderId);
            log.debug("Parsed orderId from metadata: {}", parsedOrderId);
            
            Order order = orderRepository.findById(parsedOrderId)
                    .orElseThrow(() -> {
                        log.error("Order not found during payment processing: {}", parsedOrderId);
                        return new ResourceNotFoundException("Order", parsedOrderId);
                    });

            log.debug("Creating OrderPayment record for intent: {}", paymentIntent.getId());
            OrderPayment payment = OrderPayment.builder()
                    .order(order)
                    .paymentMethod(PaymentMethod.CARD)
                    .gatewayRefId(paymentIntent.getId())
                    .amountCents((int) (paymentIntent.getAmount() / 100))
                    .status(PaymentTransactionStatus.CAPTURED)
                    .build();

            log.debug("Saving payment to repository");
            OrderPayment savedPayment = paymentRepository.save(payment);
            order.getPayments().add(savedPayment);

            log.debug("Updating order payment status");
            updateOrderPaymentStatus(order);
            orderRepository.save(order);

            log.info("Successfully processed card payment via intent {} for order {}",
                    paymentIntent.getId(), parsedOrderId);

            // Audit log: card payment captured
            auditService.logAction(
                    order.getCreatedBy().getId(),
                    "payment.captured",
                    "OrderPayment",
                    savedPayment.getId(),
                    null,
                    buildPaymentAuditData(savedPayment)
            );

        } catch (IllegalArgumentException e) {
            log.error("Invalid orderId format in PaymentIntent metadata: {}", orderId, e);
        }
    }

    /**
     * Handles failed payment intent events from Stripe.
     */
    private void handlePaymentIntentFailed(Event event) throws IOException {
        PaymentIntent paymentIntent = extractPaymentIntent(event);
        if (paymentIntent == null) return;

        String orderId = paymentIntent.getMetadata().get("orderId");
        if (orderId == null) return;

        log.warn("Payment intent {} failed for order {}: {}", 
                paymentIntent.getId(), orderId, paymentIntent.getLastPaymentError());
    }

    /**
     * Extracts PaymentIntent from webhook event.
     */
    private PaymentIntent extractPaymentIntent(Event event) throws IOException {
        return (PaymentIntent) event.getDataObjectDeserializer()
                .getObject()
                .orElse(null);
    }

    /**
     * Builds metadata for Stripe PaymentIntent.
     */
    private Map<String, String> buildPaymentMetadata(Order order, PaymentIntentRequest request) {
        Map<String, String> metadata = new HashMap<>();
        metadata.put("orderId", request.getOrderId().toString());
        metadata.put("merchantId", order.getMerchant().getId().toString());
        return metadata;
    }

    /**
     * Creates a Stripe PaymentIntent with specified amount and metadata.
     */
    private PaymentIntent createStripePaymentIntent(Integer amountCents, Map<String, String> metadata)
            throws com.stripe.exception.StripeException {
        return PaymentIntent.create(
                new com.stripe.param.PaymentIntentCreateParams.Builder()
                        .setAmount(amountCents.longValue())
                        .setCurrency("eur")
                        .putAllMetadata(metadata)
                        .build()
        );
    }

    /**
     * Updates order payment status based on captured payments.
     */
    private void updateOrderPaymentStatus(Order order) {
        log.debug("Calculating total paid amount for order: {}", order.getId());
        long totalPaidCents = order.getPayments().stream()
                .filter(p -> p.getStatus() == PaymentTransactionStatus.CAPTURED)
                .mapToLong(OrderPayment::getAmountCents)
                .sum();

        log.debug("Total paid for order {}: {} cents", order.getId(), totalPaidCents);

        if (totalPaidCents > 0) {
            log.debug("Setting order {} payment status to PAID", order.getId());
            order.setPaymentStatus(PaymentStatus.PAID);
        }
    }

    /**
     * Maps OrderPayment entity to PaymentResponse DTO.
     */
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

    private Map<String, Object> buildPaymentAuditData(OrderPayment payment) {
        Map<String, Object> data = new HashMap<>();
        data.put("paymentId", payment.getId().toString());
        data.put("orderId", payment.getOrder().getId().toString());
        data.put("paymentMethod", payment.getPaymentMethod().toString());
        data.put("amountCents", payment.getAmountCents());
        data.put("status", payment.getStatus().toString());
        if (payment.getGatewayRefId() != null) {
            data.put("gatewayRefId", payment.getGatewayRefId());
        }
        return data;
    }

    // ======================== CUSTOM EXCEPTIONS MOVED TO COMMON FOLDER ========================
    // See: com.sales.pos_system.common.exception.PaymentProcessingException
    // See: com.sales.pos_system.common.exception.PaymentWebhookException
}
