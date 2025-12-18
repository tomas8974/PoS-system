package com.sales.pos_system.payment.service;

import com.sales.pos_system.audit.service.AuditService;
import com.sales.pos_system.common.enums.PaymentMethod;
import com.sales.pos_system.common.enums.PaymentStatus;
import com.sales.pos_system.common.enums.PaymentTransactionStatus;
import com.sales.pos_system.common.exception.BusinessException;
import com.sales.pos_system.common.exception.PaymentProcessingException;
import com.sales.pos_system.common.exception.PaymentWebhookException;
import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.order.entity.Order;
import com.sales.pos_system.order.repository.OrderRepository;
import com.sales.pos_system.order.service.OrderService;
import com.sales.pos_system.payment.dto.*;
import com.sales.pos_system.payment.entity.OrderPayment;
import com.sales.pos_system.payment.repository.OrderPaymentRepository;
import com.sales.pos_system.pricing.entity.Discount;
import com.sales.pos_system.pricing.service.PricingService;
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
 * Payment service handling card and cash payments.
 * Integrates with Stripe as the third-party payment processor.
 *
 * Note: Gift card payments are now handled as discounts via PricingService.
 */
@Service
@RequiredArgsConstructor
@Transactional
@Slf4j
public class PaymentServiceImpl implements PaymentService {

    private final OrderPaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final AuditService auditService;
    private final PricingService pricingService;
    private final OrderService orderService;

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
        log.info("Creating PaymentIntent for order: {}, amount: {} cents, method: {}",
                request.getOrderId(), request.getAmountCents(), request.getMethod());

        Order order = orderRepository.findById(request.getOrderId())
                .orElseThrow(() -> {
                    log.error("Order not found when creating payment intent: {}", request.getOrderId());
                    return new ResourceNotFoundException("Order", request.getOrderId());
                });
        log.debug("Found order: {}, merchant: {}", order.getId(), order.getMerchant().getId());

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
     * @param payload   the webhook payload from Stripe
     * @param signature the Stripe signature header for verification
     * @throws RuntimeException if signature verification fails
     */
    @Override
    public void processWebhook(String payload, String signature) {
        log.info("Processing Stripe webhook, payload size: {} bytes", payload != null ? payload.length() : 0);
        Event event = verifyAndParseWebhookEvent(payload, signature);

        String eventType = event.getType();
        log.info("Stripe webhook event type: {}, eventId: {}", eventType, event.getId());

        try {
            switch (eventType) {
                case "payment_intent.succeeded":
                    log.info("Processing payment_intent.succeeded event");
                    handlePaymentIntentSucceeded(event);
                    log.info("Successfully handled payment_intent.succeeded event");
                    break;
                case "payment_intent.payment_failed":
                    log.warn("Processing payment_intent.payment_failed event");
                    handlePaymentIntentFailed(event);
                    break;
                default:
                    log.debug("Ignoring unhandled Stripe event type: {}", eventType);
            }
        } catch (Exception e) {
            log.error("Error processing Stripe webhook event {}: {}", event.getId(), e.getMessage(), e);
            // Don't rethrow - webhook should return 200 to avoid retry loops
        }
    }

    /**
     * Records a cash payment for an order.
     * Cash payments are immediately recorded as CAPTURED.
     * Supports partial payments for split checks.
     *
     * @param orderId the order ID
     * @param request contains the cash amount in cents (null = pay remaining balance)
     * @return PaymentResponse with payment details
     */
    @Override
    public PaymentResponse recordCashPayment(UUID orderId, CashPaymentRequest request) {
        Order order = orderRepository.findDetailedById(orderId)
                .orElseThrow(() -> {
                    log.error("Order not found for cash payment: {}", orderId);
                    return new ResourceNotFoundException("Order", orderId);
                });
        log.debug("Found order: {}, current payment status: {}", orderId, order.getPaymentStatus());

        // For cash: just accept what the frontend sends - it knows the correct total
        // No validation needed, cash is cash
        int amountCents;
        if (request != null && request.getAmountCents() != null && request.getAmountCents() > 0) {
            amountCents = request.getAmountCents();
        } else {
            // No amount specified - compute from order
            ensureOrderTotalsComputed(order);
            amountCents = getRemainingCentsForOrder(order);
            if (amountCents <= 0) {
                throw new BusinessException("Order is already fully paid");
            }
        }

        // Update order totals to match what's being paid
        order.setTotalCents(amountCents);

        log.info("Recording cash payment for order: {}, amount: {} cents", orderId, amountCents);

        OrderPayment payment = OrderPayment.builder()
                .order(order)
                .paymentMethod(PaymentMethod.CASH)
                .amountCents(amountCents)
                .status(PaymentTransactionStatus.CAPTURED)
                .build();

        log.debug("Saving cash payment for order: {}", orderId);
        OrderPayment savedPayment = paymentRepository.save(payment);
        order.getPayments().add(savedPayment);

        log.debug("Updating order {} payment status after cash payment", orderId);
        updateOrderPaymentStatus(order);
        orderRepository.save(order);

        // Only close order if fully paid
        if (order.getPaymentStatus() == PaymentStatus.PAID) {
            log.info("Order {} fully paid, closing order", orderId);
            orderService.closeOrder(orderId);
        } else {
            log.info("Order {} partially paid ({}/{}), not closing yet",
                    orderId, getTotalPaidCentsForOrder(order), order.getTotalCents());
        }

        log.info("Cash payment recorded successfully - paymentId: {}, order: {}, amount: {} cents",
                savedPayment.getId(), orderId, amountCents);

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
     * Records a gift card payment for an order.
     * Gift cards are stored as non-reusable FIXED_AMOUNT discounts.
     * This method validates the gift card, deducts balance, and records payment.
     *
     * @param orderId the order ID
     * @param request contains the gift card code and amount in cents
     * @param merchantId the merchant ID for validation
     * @return PaymentResponse with payment details
     */
    @Override
    public PaymentResponse recordGiftCardPayment(UUID orderId, GiftCardPaymentRequest request, UUID merchantId) {
        log.info("Recording gift card payment for order: {}, code: {}, amount: {} cents",
                orderId, request.getGiftCardCode(), request.getAmountCents());

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> {
                    log.error("Order not found for gift card payment: {}", orderId);
                    return new ResourceNotFoundException("Order", orderId);
                });

        // Find and validate the gift card (discount with reusable=false)
        Discount giftCard = pricingService.getGiftCardByCode(request.getGiftCardCode(), merchantId);
        if (giftCard == null) {
            throw new BusinessException("Gift card not found or invalid");
        }

        if (!giftCard.isValid()) {
            throw new BusinessException("Gift card is expired or inactive");
        }

        // Check balance (value is already in cents)
        int balanceCents = giftCard.getValue();
        int requestedAmount = request.getAmountCents();

        // Also validate against remaining order balance
        int remainingOrderBalance = getRemainingCentsForOrder(order);
        if (remainingOrderBalance <= 0) {
            throw new BusinessException("Order is already fully paid");
        }

        // Payment is the minimum of: requested, gift card balance, remaining order balance
        int paymentAmount = Math.min(requestedAmount, Math.min(balanceCents, remainingOrderBalance));

        if (paymentAmount <= 0) {
            throw new BusinessException("Gift card has insufficient balance");
        }

        // Deduct from gift card (convert cents back to euros for the service)
        java.math.BigDecimal deductAmount = java.math.BigDecimal.valueOf(paymentAmount)
                .divide(java.math.BigDecimal.valueOf(100), 2, java.math.RoundingMode.HALF_UP);
        pricingService.deductFromDiscount(giftCard.getId(), deductAmount);
        log.info("Deducted {} EUR from gift card {}", deductAmount, giftCard.getCode());

        // Record the payment
        OrderPayment payment = OrderPayment.builder()
                .order(order)
                .paymentMethod(PaymentMethod.GIFT_CARD)
                .amountCents(paymentAmount)
                .gatewayRefId("GIFTCARD_" + giftCard.getCode())
                .status(PaymentTransactionStatus.CAPTURED)
                .build();

        OrderPayment savedPayment = paymentRepository.save(payment);
        order.getPayments().add(savedPayment);

        updateOrderPaymentStatus(order);
        orderRepository.save(order);

        // Only close order if fully paid
        if (order.getPaymentStatus() == PaymentStatus.PAID) {
            log.info("Order {} fully paid, closing order", orderId);
            orderService.closeOrder(orderId);
        } else {
            log.info("Order {} partially paid ({}/{}), not closing yet",
                    orderId, getTotalPaidCentsForOrder(order), order.getTotalCents());
        }

        log.info("Gift card payment recorded - paymentId: {}, order: {}, amount: {} cents",
                savedPayment.getId(), orderId, paymentAmount);

        // Audit log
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
        log.debug("Fetching payment by ID: {}", paymentId);
        OrderPayment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> {
                    log.error("Payment not found: {}", paymentId);
                    return new ResourceNotFoundException("Payment", paymentId);
                });
        log.debug("Found payment: {}, method: {}, status: {}, amount: {} cents",
                paymentId, payment.getPaymentMethod(), payment.getStatus(), payment.getAmountCents());
        return mapToPaymentResponse(payment);
    }

    /**
     * Gets the remaining balance for an order.
     * Used by split payment UI to track payment progress.
     *
     * @param orderId the order ID
     * @return BalanceResponse with total, paid, remaining amounts and status
     */
    @Override
    @Transactional(readOnly = true)
    public BalanceResponse getOrderBalance(UUID orderId) {
        log.debug("Getting balance for order: {}", orderId);
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> {
                    log.error("Order not found for balance check: {}", orderId);
                    return new ResourceNotFoundException("Order", orderId);
                });

        int totalCents = order.getTotalCents();
        int paidCents = getTotalPaidCentsForOrder(order);
        int remainingCents = totalCents - paidCents;

        log.debug("Order {} balance: total={}, paid={}, remaining={}",
                orderId, totalCents, paidCents, remainingCents);

        return BalanceResponse.builder()
                .totalCents(totalCents)
                .paidCents(paidCents)
                .remainingCents(remainingCents)
                .paymentStatus(order.getPaymentStatus())
                .build();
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
        log.debug("Extracting PaymentIntent from succeeded event");
        PaymentIntent paymentIntent = extractPaymentIntent(event);
        if (paymentIntent == null) {
            log.error("Could not deserialize PaymentIntent from webhook event: {}", event.getId());
            return;
        }
        log.debug("PaymentIntent extracted: {}, amount: {}", paymentIntent.getId(), paymentIntent.getAmount());

        String orderId = paymentIntent.getMetadata().get("orderId");
        if (orderId == null) {
            log.error("PaymentIntent {} missing orderId in metadata", paymentIntent.getId());
            return;
        }

        // Idempotency check: skip if already processed
        if (paymentRepository.findByGatewayRefId(paymentIntent.getId()).isPresent()) {
            log.info("Duplicate webhook - Payment for intent {} already exists, skipping", paymentIntent.getId());
            return;
        }

        try {
            UUID parsedOrderId = UUID.fromString(orderId);

            // Retry logic to handle race condition where webhook arrives before order transaction commits
            Order order = findOrderWithRetry(parsedOrderId, 5, 200);
            if (order == null) {
                // Stale webhook from previous session - already logged as warning, just return
                return;
            }

            // Ensure order has computed totals (may be null if not yet computed)
            ensureOrderTotalsComputed(order);

            log.debug("Creating OrderPayment record for intent: {}", paymentIntent.getId());
            OrderPayment payment = OrderPayment.builder()
                    .order(order)
                    .paymentMethod(PaymentMethod.CARD)
                    .gatewayRefId(paymentIntent.getId())
                    .amountCents(paymentIntent.getAmount().intValue())
                    .status(PaymentTransactionStatus.CAPTURED)
                    .build();

            log.debug("Saving payment to repository");
            OrderPayment savedPayment = paymentRepository.save(payment);
            order.getPayments().add(savedPayment);

            log.debug("Updating order payment status");
            updateOrderPaymentStatus(order);
            orderRepository.save(order);

            // Only close order if fully paid
            if (order.getPaymentStatus() == PaymentStatus.PAID) {
                log.info("Order {} fully paid, closing order", parsedOrderId);
                orderService.closeOrder(parsedOrderId);
            } else {
                log.info("Order {} partially paid ({}/{}), not closing yet",
                        parsedOrderId, getTotalPaidCentsForOrder(order), order.getTotalCents());
            }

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
     * Sets PARTIALLY_PAID if some but not all paid, PAID if fully paid.
     */
    private void updateOrderPaymentStatus(Order order) {
        log.debug("Calculating total captured payments for order: {}", order.getId());
        int totalPaidCents = getTotalPaidCentsForOrder(order);
        int totalCents = order.getTotalCents();

        log.debug("Order {} - Total captured: {} cents, order total: {} cents",
                order.getId(), totalPaidCents, totalCents);

        if (totalPaidCents >= totalCents) {
            log.info("Updating order {} payment status to PAID (paid: {} >= total: {})",
                    order.getId(), totalPaidCents, totalCents);
            order.setPaymentStatus(PaymentStatus.PAID);
        } else if (totalPaidCents > 0) {
            log.info("Updating order {} payment status to PARTIALLY_PAID (paid: {} / total: {})",
                    order.getId(), totalPaidCents, totalCents);
            order.setPaymentStatus(PaymentStatus.PARTIALLY_PAID);
        }
    }

    /**
     * Calculates total captured payments for an order.
     */
    private int getTotalPaidCentsForOrder(Order order) {
        return order.getPayments().stream()
                .filter(p -> p.getStatus() == PaymentTransactionStatus.CAPTURED)
                .mapToInt(OrderPayment::getAmountCents)
                .sum();
    }

    /**
     * Validates that the payment amount doesn't exceed remaining balance.
     * @throws BusinessException if payment would exceed remaining balance
     */
    private void validatePaymentAmount(Order order, int amountCents) {
        int totalPaid = getTotalPaidCentsForOrder(order);
        int remaining = order.getTotalCents() - totalPaid;

        if (amountCents > remaining) {
            log.warn("Payment amount {} exceeds remaining balance {} for order {}",
                    amountCents, remaining, order.getId());
            throw new BusinessException(
                    String.format("Payment amount (%d cents) exceeds remaining balance (%d cents)",
                            amountCents, remaining));
        }
    }

    /**
     * Calculates remaining balance for an order.
     */
    private int getRemainingCentsForOrder(Order order) {
        return order.getTotalCents() - getTotalPaidCentsForOrder(order);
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

    /**
     * Computes order totals from actual order data.
     * ALWAYS recomputes for OPEN orders to include taxes/fees/tips/discounts.
     * Only trusts stored values for CLOSED orders.
     */
    private void ensureOrderTotalsComputed(Order order) {
        // For CLOSED orders with stored total, trust it
        if (order.getStatus() == com.sales.pos_system.common.enums.OrderStatus.CLOSED
                && order.getTotalCents() != null) {
            return;
        }

        // Log what we're working with
        log.info("Computing totals for order {}. Lines: {}, Taxes: {}, Fees: {}",
                order.getId(),
                order.getLines() != null ? order.getLines().size() : 0,
                order.getTaxes() != null ? order.getTaxes().size() : 0,
                order.getFees() != null ? order.getFees().size() : 0);

        // Always compute fresh for OPEN orders
        int subtotalCents = order.getLines().stream()
                .mapToInt(line -> line.getLineTotalCents() != null ? line.getLineTotalCents() : 0)
                .sum();

        // Log each tax for debugging
        int taxCents = 0;
        if (order.getTaxes() != null) {
            for (var tax : order.getTaxes()) {
                int amt = tax.getTaxAmountCents() != null ? tax.getTaxAmountCents() : 0;
                log.info("  Tax: {} = {} cents", tax.getTax() != null ? tax.getTax().getName() : "unknown", amt);
                taxCents += amt;
            }
        }

        // Log each fee for debugging
        int feeCents = 0;
        if (order.getFees() != null) {
            for (var fee : order.getFees()) {
                int amt = fee.getFeeAmountCents() != null ? fee.getFeeAmountCents() : 0;
                log.info("  Fee: {} = {} cents", fee.getFee() != null ? fee.getFee().getName() : "unknown", amt);
                feeCents += amt;
            }
        }

        int tipCents = order.getTipCents() != null ? order.getTipCents() : 0;

        int discountCents = 0;
        if (order.getDiscount() != null) {
            if (order.getDiscountCents() != null && order.getDiscountCents() > 0) {
                discountCents = order.getDiscountCents();
            } else {
                discountCents = calculateDiscountAmount(order.getDiscount(), subtotalCents);
            }
        }

        int totalCents = Math.max(0, subtotalCents + taxCents + feeCents + tipCents - discountCents);
        order.setTotalCents(totalCents);
        order.setSubtotalCents(subtotalCents);
        order.setTaxCents(taxCents);
        order.setFeeCents(feeCents);
        order.setDiscountCents(discountCents);
        log.info("Order {} FINAL totals: total={}, subtotal={}, tax={}, fee={}, tip={}, discount={}",
                order.getId(), totalCents, subtotalCents, taxCents, feeCents, tipCents, discountCents);
    }

    /**
     * Calculate discount amount based on discount type and value.
     * Value is Integer: PERCENTAGE=whole number (10=10%), FIXED_AMOUNT=cents (500=5.00)
     */
    private int calculateDiscountAmount(com.sales.pos_system.pricing.entity.Discount discount, int baseAmountCents) {
        if (discount == null || discount.getValue() == null) {
            return 0;
        }

        if (discount.getDiscountType() == com.sales.pos_system.pricing.entity.Discount.DiscountType.PERCENTAGE) {
            // Percentage discount: value is whole number (10 = 10%)
            return (int) Math.round(baseAmountCents * discount.getValue() / 100.0);
        } else if (discount.getDiscountType() == com.sales.pos_system.pricing.entity.Discount.DiscountType.FIXED_AMOUNT) {
            // Fixed amount discount: value is already in cents
            return Math.min(discount.getValue(), baseAmountCents);
        }

        return 0;
    }

    /**
     * Finds an order by ID with retry logic to handle race conditions.
     * This is needed because Stripe webhooks can arrive before the order transaction
     * is fully committed to the database.
     *
     * @param orderId the order ID to find
     * @param maxRetries maximum number of retry attempts
     * @param initialDelayMs initial delay between retries in milliseconds (doubles each retry)
     * @return the Order if found, or null if not found after all retries
     */
    private Order findOrderWithRetry(UUID orderId, int maxRetries, long initialDelayMs) {
        long delayMs = initialDelayMs;

        for (int attempt = 1; attempt <= maxRetries; attempt++) {
            var orderOpt = orderRepository.findDetailedById(orderId);
            if (orderOpt.isPresent()) {
                if (attempt > 1) {
                    log.info("Order {} found on retry attempt {}", orderId, attempt);
                }
                return orderOpt.get();
            }

            if (attempt < maxRetries) {
                log.debug("Order {} not found on attempt {}, retrying in {}ms", orderId, attempt, delayMs);
                try {
                    Thread.sleep(delayMs);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    log.warn("Retry interrupted while waiting for order {}", orderId);
                    break;
                }
                delayMs *= 2; // Exponential backoff
            }
        }

        // Stale webhook from previous session - log as warning, not error
        log.warn("Order {} not found after {} retries (likely stale webhook from previous session)", orderId, maxRetries);
        return null;
    }
}
