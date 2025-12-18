package com.sales.pos_system.order.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sales.pos_system.audit.service.AuditService;
import com.sales.pos_system.catalog.entity.Product;
import com.sales.pos_system.catalog.entity.ProductVariation;
import com.sales.pos_system.catalog.repository.ProductVariationRepository;
import com.sales.pos_system.catalog.service.CatalogService;
import com.sales.pos_system.common.enums.OrderStatus;
import com.sales.pos_system.common.enums.PaymentStatus;
import com.sales.pos_system.common.exception.BusinessException;
import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.inventory.service.InventoryService;
import com.sales.pos_system.merchant.service.MerchantService;
import com.sales.pos_system.merchant.entity.Merchant;
import com.sales.pos_system.order.dto.*;
import com.sales.pos_system.order.entity.*;
import com.sales.pos_system.order.repository.*;
import com.sales.pos_system.order.validator.OrderValidator;
import com.sales.pos_system.payment.dto.PaymentIntentRequest;
import com.sales.pos_system.payment.dto.PaymentIntentResponse;
import com.sales.pos_system.payment.dto.InitiatePaymentRequest;
import com.sales.pos_system.payment.entity.OrderPayment;
import com.sales.pos_system.payment.service.PaymentService;
import com.sales.pos_system.pricing.dto.PricingResponse;
import com.sales.pos_system.pricing.entity.Discount;
import com.sales.pos_system.pricing.entity.Fee;
import com.sales.pos_system.pricing.entity.Tax;
import com.sales.pos_system.pricing.repository.FeeRepository;
import com.sales.pos_system.pricing.repository.TaxRepository;
import com.sales.pos_system.pricing.service.PricingService;
import com.sales.pos_system.user.service.UserService;
import com.sales.pos_system.user.entity.User;


import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;


@Service
@RequiredArgsConstructor
@Transactional
@Slf4j
public class OrderServiceImpl implements OrderService {

    private final OrderRepository orderRepository;
    private final OrderLineRepository orderLineRepository;
    private final OrderFeeRepository orderFeeRepository;
    private final CatalogService catalogService;
    private final ProductVariationRepository productVariationRepository;
    private final InventoryService inventoryService;
    private final MerchantService merchantService;
    private final UserService userService;
    private final PricingService pricingService;
    private final TaxRepository taxRepository;
    private final FeeRepository feeRepository;
    private final OrderTaxRepository orderTaxRepository;
    private final OrderLineTaxRepository orderLineTaxRepository;
    private final OrderValidator orderValidator;
    private final AuditService auditService;

    @Autowired
    @Lazy
    private PaymentService paymentService;

    @Override
    public Order createOrder(UUID merchantId, UUID userId, OrderCreateRequest request) {
        log.info("Creating order for merchant: {}, user: {}", merchantId, userId);
        Merchant merchant = merchantService.getMerchantById(merchantId);
        User user = userService.getUserById(userId);
        if (!user.getMerchant().getId().equals(merchant.getId())) {
            log.error("User {} does not belong to merchant {}", userId, merchantId);
            throw new BusinessException("User does not belong to this merchang");
        }
        if (request.getItems().isEmpty()) {
            log.error("Order creation failed: no items provided");
            throw new BusinessException("Order must contain at least one item.");
        }
        log.debug("Validating {} order line items", request.getItems().size());
        for (OrderLineCreateRequest line : request.getItems()) {
            orderValidator.validateOrderLineRequest(line);
        }

        orderValidator.resolveAndValidateProductsServices(merchant, request.getItems());
        orderValidator.validateDuplicateItems(request.getItems());
        log.debug("Order validation passed for merchant: {}", merchantId);
        if (merchantService.isInventoryEnabled(merchantId)) {
            log.debug("Reserving stock for {} items", request.getItems().size());
            reserveStock(request.getItems());
        }
        Order order = createOrderEntity(merchant, user);

        var savedOrder = orderRepository.save(order);

        List<OrderLine> orderLines = createOrderLines(savedOrder, request.getItems());

        for (OrderLine orderLine : orderLines) {
            var savedOrderLine = orderLineRepository.save(orderLine);
            order.addLine(savedOrderLine);

        }
        savedOrder.setLines(new HashSet<>(orderLines));
        savedOrder = orderRepository.save(savedOrder);
        log.info("Order created successfully with ID: {}, lines: {}", savedOrder.getId(), orderLines.size());

        // computing totals
        PricingResponse computed = pricingService.computeTotals(order.getMerchant().getId(), order.getLines());

        Integer subtotalCents = computed.getSubtotalCents().intValue();
        Integer taxCents = computed.getTaxCents().intValue();
        Integer feeCents = order.getFees().stream().mapToInt(OrderFee::getFeeAmountCents).sum();


        // compute: subtotal + tax + fees + tip - discount
        Integer totalCents = subtotalCents + taxCents + feeCents;

        savedOrder.setTotalCents(totalCents);
        savedOrder = orderRepository.save(savedOrder);
        // Audit log: order created
        auditService.logAction(
                user.getId(),
                "order.created",
                "Order",
                savedOrder.getId(),
                null,
                buildOrderAuditData(savedOrder)
        );

        return savedOrder;
    }

    @Override
    public PaymentIntentResponse initiatePayment(UUID orderId, InitiatePaymentRequest request) {
        log.info("Initiating payment for order: {}, method: {}", orderId, request.getMethod());
        Order order = getOrderOrThrow(orderId);

        if (order.getLines().isEmpty()) {
            log.error("Cannot initiate payment for empty order: {}", orderId);
            throw new BusinessException("Cannot initiate payment for an empty order");
        }

        // Calculate final amount from actual order data (not recomputed)
        // This ensures taxes/fees added to the order are included
        int subtotalCents = order.getLines().stream()
                .mapToInt(line -> line.getLineTotalCents() != null ? line.getLineTotalCents() : 0)
                .sum();
        int taxCents = order.getTaxes() != null ? order.getTaxes().stream()
                .mapToInt(t -> t.getTaxAmountCents() != null ? t.getTaxAmountCents() : 0)
                .sum() : 0;
        int feeCents = order.getFees() != null ? order.getFees().stream()
                .mapToInt(f -> f.getFeeAmountCents() != null ? f.getFeeAmountCents() : 0)
                .sum() : 0;
        int tipCents = order.getTipCents() != null ? order.getTipCents() : 0;
        int discountCents = 0;

        // Use stored discount amount if available, otherwise calculate
        if (order.getDiscount() != null) {
            if (order.getDiscountCents() != null) {
                discountCents = order.getDiscountCents();
            } else {
                discountCents = calculateDiscountAmount(order.getDiscount(), subtotalCents);
            }
        }

        int totalCents = Math.max(0, subtotalCents + taxCents + feeCents + tipCents - discountCents);

        log.info("Initiating payment for order: {} with amount: {} cents (subtotal: {}, tax: {}, fees: {}, tip: {}, discount: {})",
                orderId, totalCents, subtotalCents, taxCents, feeCents, tipCents, discountCents);

        // Handle zero-amount payment (fully covered by discount/gift card)
        if (totalCents == 0) {
            log.info("Order {} fully covered by discount, marking as paid without payment gateway", orderId);
            // Create a zero-amount payment record to track that order was "paid"
            order.setPaymentStatus(PaymentStatus.PAID);
            orderRepository.save(order);

            return PaymentIntentResponse.builder()
                    .id("FREE_ORDER_" + orderId)
                    .clientSecret(null)
                    .status("succeeded")
                    .build();
        }

        PaymentIntentRequest paymentRequest = PaymentIntentRequest.builder()
                .orderId(orderId)
                .amountCents(totalCents)
                .method(request.getMethod())
                .build();

        return paymentService.createPaymentIntent(paymentRequest);
    }

    @Override
    @Transactional(readOnly = true)
    public Order getOrderById(UUID id) {
        log.debug("Fetching order by ID: {}", id);
        Order order = getOrderOrThrow(id);
        log.debug("Found order: {}, status: {}, lines: {}", id, order.getStatus(), order.getLines().size());
        return order;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Order> getOrdersByMerchant(UUID merchantId) {
        log.debug("Fetching orders for merchant: {}", merchantId);
        Merchant merchant = merchantService.getMerchantById(merchantId);
        List<Order> orders = orderRepository.findByMerchantId(merchant.getId()).stream()
                .toList();
        log.info("Found {} orders for merchant: {}", orders.size(), merchantId);
        return orders;
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Order> findAllOrdersByMerchant(UUID merchantId, Pageable pageable) {
        return orderRepository.findAllOrdersByMerchantId(merchantId, pageable);
    }

    @Override
    public Order addLineToOrder(UUID orderId, UUID merchantId, OrderLineCreateRequest request) {
        log.info("Adding line to order: {}, productId: {}, serviceId: {}, qty: {}",
                orderId, request.getProductId(), request.getServiceId(), request.getQuantity());
        orderValidator.validateOrderLineRequest(request);
        Merchant merchant = merchantService.getMerchantById(merchantId);
        Order order = getOrderOrThrow(orderId);
        if (!order.getMerchant().getId().equals(merchant.getId())) {
            log.error("Order {} does not belong to merchant {}", orderId, merchantId);
            throw new BusinessException("Order does not belong to this merchant");
        }

        if (order.getStatus() != OrderStatus.OPEN || order.getPaymentStatus() == PaymentStatus.PAID) {
            log.error("Cannot add line to order {}: status={}, paymentStatus={}",
                    orderId, order.getStatus(), order.getPaymentStatus());
            throw new BusinessException("Cannot modify a closed, cancelled or paid order.");
        }

        orderValidator.resolveAndValidateProductService(merchant, request);

        orderValidator.validateNoDuplicateLine(order, request);

        if (request.getProductId() != null && merchantService.isInventoryEnabled(order.getMerchant().getId())) {
            inventoryService.reserveStock(request.getProductId(), request.getQuantity());
        }
        OrderLine orderLine = createOrderLine(order, request);
        var savedOrderLine = orderLineRepository.save(orderLine);
        order.addLine(savedOrderLine);
        // Recalculate all order totals after adding line
        recalculateOrderTotals(order);
        var savedOrder = orderRepository.save(order);
        log.info("Line added to order: {}, lineId: {}", orderId, savedOrderLine.getId());

        // Audit log: line added
        auditService.logAction(
                order.getCreatedBy().getId(),
                "order.line_added",
                "Order",
                savedOrder.getId(),
                null,
                buildOrderLineAuditData(savedOrderLine)
        );

        return savedOrder;
    }

    @Override
    public Order removeLineFromOrder(UUID orderId, UUID lineId) {
        log.info("Removing line: {} from order: {}", lineId, orderId);
        Order order = getOrderOrThrow(orderId);

        OrderLine orderLine = orderLineRepository.findById(lineId)
                .orElseThrow(() -> {
                    log.error("Order line not found: {}", lineId);
                    return new ResourceNotFoundException("Order line", lineId);
                });

        if (order.getStatus() != OrderStatus.OPEN || order.getPaymentStatus() == PaymentStatus.PAID) {
            log.error("Cannot remove line from order {}: status={}, paymentStatus={}",
                    orderId, order.getStatus(), order.getPaymentStatus());
            throw new BusinessException("Cannot modify a closed, cancelled or paid order.");
        }

        if (!order.getLines().contains(orderLine)) {
            log.error("Order line {} does not belong to order {}", lineId, orderId);
            throw new BusinessException("Order line does not belong to the specified Order.");
        }

        if (orderLine.getProduct() != null && merchantService.isInventoryEnabled(order.getMerchant().getId())) {
            inventoryService.releaseReservation(orderLine.getProduct().getId(), orderLine.getQuantity());
        }

        Map<String, Object> lineDataBefore = buildOrderLineAuditData(orderLine);

        order.removeLine(orderLine);
        orderLineRepository.delete(orderLine);
        // Recalculate all order totals after removing line
        recalculateOrderTotals(order);
        var savedOrder = orderRepository.save(order);
        log.info("Line removed from order: {}, remaining lines: {}", orderId, savedOrder.getLines().size());

        // Audit log: line removed
        auditService.logAction(
                order.getCreatedBy().getId(),
                "order.line_removed",
                "Order",
                savedOrder.getId(),
                lineDataBefore,
                null
        );

        return savedOrder;
    }

    @Override
    public Order updateOrder(UUID orderId, OrderUpdateRequest request) {
        log.info("Updating order {} with {} items", orderId,
                request.getItems() != null ? request.getItems().size() : 0);
        Order order = getOrderOrThrow(orderId);

        // Get order-level discount if provided
        final com.sales.pos_system.pricing.entity.Discount orderDiscount = request.getDiscountId() != null
                ? pricingService.getDiscountById(request.getDiscountId())
                : null;

        // Persist order-level discount
        order.setDiscount(orderDiscount);

        // Update line quantities and discounts if provided
        if (request.getItems() != null) {
            for (OrderUpdateRequest.OrderLineUpdateRequest itemUpdate : request.getItems()) {
                order.getLines().stream()
                        .filter(line -> line.getId().equals(itemUpdate.getId()))
                        .findFirst()
                        .ifPresent(line -> {
                            // Update quantity first
                            if (itemUpdate.getQuantity() != null && itemUpdate.getQuantity() > 0) {
                                line.setQuantity(itemUpdate.getQuantity());
                            }

                            // Calculate base line total (quantity * unit price)
                            int baseTotal = line.getUnitPriceCents() * line.getQuantity();

                            // Determine discount to apply
                            com.sales.pos_system.pricing.entity.Discount discountToApply = null;

                                try {
                                    if (itemUpdate.getDiscountId() != null) {
                                        discountToApply = pricingService.getDiscountById(itemUpdate.getDiscountId());
                                    }
                                    line.setDiscount(discountToApply);
                                } catch (Exception e) {
                                    log.warn("Discount {} not found for line {}", itemUpdate.getDiscountId(), line.getId());
                                }


                            // Calculate discount amount and update line total
                            int discountAmount = 0;
                            if (discountToApply != null) {
                                discountAmount = calculateDiscountAmount(discountToApply, baseTotal);
                                log.info("Line {} discount: {} cents off from base total {} cents",
                                        line.getId(), discountAmount, baseTotal);
                            }

                            // Set final line total (base - discount)
                            int finalTotal = Math.max(0, baseTotal - discountAmount);
                            line.setLineTotalCents(finalTotal);
                            log.info("Line {} final total: {} cents", line.getId(), finalTotal);
                        });
            }
        }

        // Recalculate all order totals after item changes
        recalculateOrderTotals(order);
        order.setUpdatedAt(LocalDateTime.now());
        var savedOrder = orderRepository.save(order);
        log.info("Order {} updated successfully", orderId);
        return savedOrder;
    }

    /**
     * Calculate discount amount based on discount type and value.
     * Value is Integer: PERCENTAGE=whole number (10=10%), FIXED_AMOUNT=cents (500=€5)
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
     * Recalculate and persist all order totals from current order data.
     * This ensures subtotal, tax, fee, discount, and total are always consistent.
     */
    private void recalculateOrderTotals(Order order) {
        // Subtotal from order lines
        int subtotalCents = order.getLines().stream()
                .mapToInt(line -> line.getLineTotalCents() != null ? line.getLineTotalCents() : 0)
                .sum();
        order.setSubtotalCents(subtotalCents);

        // Tax from applied order taxes
        int taxCents = order.getTaxes() != null ? order.getTaxes().stream()
                .mapToInt(t -> t.getTaxAmountCents() != null ? t.getTaxAmountCents() : 0)
                .sum() : 0;
        order.setTaxCents(taxCents);

        // Fees from applied order fees
        int feeCents = order.getFees() != null ? order.getFees().stream()
                .mapToInt(f -> f.getFeeAmountCents() != null ? f.getFeeAmountCents() : 0)
                .sum() : 0;
        order.setFeeCents(feeCents);

        // Tip (already stored on order)
        int tipCents = order.getTipCents() != null ? order.getTipCents() : 0;

        // Discount - calculate if not already stored
        int discountCents = 0;
        if (order.getDiscount() != null) {
            if (order.getDiscountCents() != null && order.getDiscountCents() > 0) {
                discountCents = order.getDiscountCents();
            } else {
                discountCents = calculateDiscountAmount(order.getDiscount(), subtotalCents);
                order.setDiscountCents(discountCents);
            }
        }

        // Total = subtotal + tax + fees + tip - discount
        int totalCents = Math.max(0, subtotalCents + taxCents + feeCents + tipCents - discountCents);
        order.setTotalCents(totalCents);

        log.debug("Order {} totals recalculated: subtotal={}, tax={}, fee={}, tip={}, discount={}, total={}",
                order.getId(), subtotalCents, taxCents, feeCents, tipCents, discountCents, totalCents);
    }

    @Override
    public Order updateOrderStatus(UUID orderId, OrderStatusUpdateRequest request) {
        log.info("Updating order {} status to: {}", orderId, request.getStatus());
        Order order = getOrderOrThrow(orderId);
        OrderStatus previousStatus = order.getStatus();

        order.setStatus(request.getStatus());
        order.setUpdatedAt(LocalDateTime.now());
        var savedOrder = orderRepository.save(order);
        log.info("Order {} status updated from {} to {}", orderId, previousStatus, savedOrder.getStatus());
        return savedOrder;
    }

    @Override
    public Order closeOrder(UUID orderId) {
        log.info("Closing order: {}", orderId);
        Order order = getOrderOrThrow(orderId);
        if (order.getStatus() != OrderStatus.OPEN || order.getPaymentStatus() != PaymentStatus.PAID) {
            log.error("Cannot close order {}: status={}, paymentStatus={}",
                    orderId, order.getStatus(), order.getPaymentStatus());
            throw new BusinessException("Cannot close a closed, cancelled or unpaid order.");
        }

        if (order.getLines().isEmpty()) {
            log.error("Cannot close empty order: {}", orderId);
            throw new BusinessException("Cannot close an empty order");
        }

        Map<String, Object> dataBefore = buildOrderAuditData(order);

        if (merchantService.isInventoryEnabled(order.getMerchant().getId())) {
            commitStock(order.getLines());
        }

        // Compute totals from actual order data (not recomputed)
        // This ensures taxes/fees added to the order are properly recorded
        int subtotalCents = order.getLines().stream()
                .mapToInt(line -> line.getLineTotalCents() != null ? line.getLineTotalCents() : 0)
                .sum();
        int taxCents = order.getTaxes() != null ? order.getTaxes().stream()
                .mapToInt(t -> t.getTaxAmountCents() != null ? t.getTaxAmountCents() : 0)
                .sum() : 0;
        int feeCents = order.getFees() != null ? order.getFees().stream()
                .mapToInt(f -> f.getFeeAmountCents() != null ? f.getFeeAmountCents() : 0)
                .sum() : 0;
        int tipCents = order.getTipCents() != null ? order.getTipCents() : 0;

        // Use stored discount amount if available, otherwise calculate
        int discountCents = 0;
        if (order.getDiscount() != null) {
            if (order.getDiscountCents() != null) {
                discountCents = order.getDiscountCents();
            } else {
                discountCents = calculateDiscountAmount(order.getDiscount(), subtotalCents);
            }
            log.info("Order {} discount: {} cents", orderId, discountCents);

            // Auto-deduct gift card balance if non-reusable (gift card)
            if (order.getDiscount().isGiftCard() && discountCents > 0) {
                BigDecimal deductAmount = BigDecimal.valueOf(discountCents).divide(BigDecimal.valueOf(100), 2, java.math.RoundingMode.HALF_UP);
                pricingService.deductFromDiscount(order.getDiscount().getId(), deductAmount);
                log.info("Gift card {} balance deducted by {} EUR", order.getDiscount().getId(), deductAmount);
            }
        }

        int totalCents = subtotalCents + taxCents + feeCents + tipCents - discountCents;

        // Persist order-level totals
        order.setSubtotalCents(subtotalCents);
        order.setTaxCents(taxCents);
        order.setFeeCents(feeCents);
        order.setDiscountCents(discountCents);
        order.setTotalCents(totalCents);

        order.setStatus(OrderStatus.CLOSED);
        order.setUpdatedAt(LocalDateTime.now());
        order.setClosedAt(order.getUpdatedAt());
        var savedOrder = orderRepository.save(order);
        log.info("Order {} closed successfully at {} with total {} cents", orderId, savedOrder.getClosedAt(), totalCents);

        // Audit log: order closed
        auditService.logAction(
                order.getCreatedBy().getId(),
                "order.closed",
                "Order",
                savedOrder.getId(),
                dataBefore,
                buildOrderAuditData(savedOrder)
        );

        return savedOrder;
    }

    @Override
    public Order cancelOrder(UUID orderId) {
        log.info("Cancelling order: {}", orderId);
        Order order = getOrderOrThrow(orderId);

        if (order.getStatus() != OrderStatus.OPEN) {
            log.error("Cannot cancel order {}: status={}", orderId, order.getStatus());
            throw new BusinessException("Can only cancel open orders. Order is " + order.getStatus());
        }

        Map<String, Object> dataBefore = buildOrderAuditData(order);

        if (merchantService.isInventoryEnabled(order.getMerchant().getId())) {
            log.debug("Releasing inventory reservations for order: {}", orderId);
            for (OrderLine orderline : order.getLines()) {
                if (orderline.getProduct() != null) {
                    inventoryService.releaseReservation(orderline.getProduct().getId(), orderline.getQuantity());
                }
            }
        }

        // Compute and persist breakdown totals before cancelling (for history display)
        int subtotalCents = order.getLines().stream()
                .mapToInt(line -> line.getLineTotalCents() != null ? line.getLineTotalCents() : 0)
                .sum();
        int taxCents = order.getTaxes() != null ? order.getTaxes().stream()
                .mapToInt(t -> t.getTaxAmountCents() != null ? t.getTaxAmountCents() : 0)
                .sum() : 0;
        int feeCents = order.getFees() != null ? order.getFees().stream()
                .mapToInt(f -> f.getFeeAmountCents() != null ? f.getFeeAmountCents() : 0)
                .sum() : 0;
        int tipCents = order.getTipCents() != null ? order.getTipCents() : 0;
        int discountCents = 0;
        if (order.getDiscount() != null) {
            discountCents = calculateDiscountAmount(order.getDiscount(), subtotalCents);
        }
        int totalCents = Math.max(0, subtotalCents + taxCents + feeCents + tipCents - discountCents);

        order.setSubtotalCents(subtotalCents);
        order.setTaxCents(taxCents);
        order.setFeeCents(feeCents);
        order.setDiscountCents(discountCents);
        order.setTotalCents(totalCents);
        log.debug("Order {} totals computed: subtotal={}, tax={}, fee={}, tip={}, discount={}, total={}",
                orderId, subtotalCents, taxCents, feeCents, tipCents, discountCents, totalCents);

        order.setStatus(OrderStatus.CANCELLED);
        order.setUpdatedAt(LocalDateTime.now());
        order.setClosedAt(order.getUpdatedAt());
        var savedOrder = orderRepository.save(order);
        log.info("Order {} cancelled successfully", orderId);

        // Audit log: order cancelled
        auditService.logAction(
                order.getCreatedBy().getId(),
                "order.cancelled",
                "Order",
                savedOrder.getId(),
                dataBefore,
                buildOrderAuditData(savedOrder)
        );

        return savedOrder;
    }

    @Override
    public void recordPayment(UUID orderId, UUID paymentId, int amountCents) {
        log.debug("Recording payment: {} for order: {}, amount: {} cents", paymentId, orderId, amountCents);

        Order order = getOrderOrThrow(orderId);

        // Calculate total paid
        long totalPaidCents = order.getPayments().stream()
                .mapToLong(OrderPayment::getAmountCents)
                .sum();

        log.debug("Total paid for order: {}: {} cents", orderId, totalPaidCents + amountCents);

        // Calculate order total from actual order data (not recomputed)
        // This ensures taxes/fees/tips/discounts added to the order are included
        int subtotalCents = order.getLines().stream()
                .mapToInt(line -> line.getLineTotalCents() != null ? line.getLineTotalCents() : 0)
                .sum();
        int taxCents = order.getTaxCents() != null ? order.getTaxCents() :
                (order.getTaxes() != null ? order.getTaxes().stream()
                    .mapToInt(t -> t.getTaxAmountCents() != null ? t.getTaxAmountCents() : 0)
                    .sum() : 0);
        int feeCents = order.getFeeCents() != null ? order.getFeeCents() :
                (order.getFees() != null ? order.getFees().stream()
                    .mapToInt(f -> f.getFeeAmountCents() != null ? f.getFeeAmountCents() : 0)
                    .sum() : 0);
        int tipCents = order.getTipCents() != null ? order.getTipCents() : 0;
        int discountCents = 0;
        if (order.getDiscount() != null) {
            if (order.getDiscountCents() != null) {
                discountCents = order.getDiscountCents();
            } else {
                discountCents = calculateDiscountAmount(order.getDiscount(), subtotalCents);
            }
        }

        int orderTotalCents = Math.max(0, subtotalCents + taxCents + feeCents + tipCents - discountCents);
        log.debug("Order {} total: {} cents (subtotal: {}, tax: {}, fees: {}, tip: {}, discount: {})",
                orderId, orderTotalCents, subtotalCents, taxCents, feeCents, tipCents, discountCents);

        // Update payment status
        if ((totalPaidCents + amountCents) >= orderTotalCents) {
            log.debug("Order: {} fully paid, updating payment status to PAID", orderId);
            order.setPaymentStatus(PaymentStatus.PAID);
        } else {
            log.debug("Order: {} partially paid, updating payment status to PARTIALLY_PAID", orderId);
            order.setPaymentStatus(PaymentStatus.PARTIALLY_PAID);
        }

        orderRepository.save(order);
        log.info("Successfully recorded payment for order: {}", orderId);
    }

    @Override
    public Order applyTip(UUID orderId, Integer tipCents) {
        log.info("Applying tip of {} cents to order: {}", tipCents, orderId);
        Order order = getOrderOrThrow(orderId);

        if (order.getStatus() != OrderStatus.OPEN) {
            log.error("Cannot apply tip to non-open order {}: status={}", orderId, order.getStatus());
            throw new BusinessException("Cannot modify a closed, cancelled or refunded order");
        }

        order.setTipCents(tipCents);
        // Recalculate all order totals
        recalculateOrderTotals(order);
        order.setUpdatedAt(LocalDateTime.now());
        var savedOrder = orderRepository.save(order);
        log.info("Tip of {} cents applied to order: {}", tipCents, orderId);

        return savedOrder;
    }

    @Override
    public Order applyDiscount(UUID orderId, UUID discountId) {
        log.info("Applying discount {} to order: {}", discountId, orderId);
        Order order = getOrderOrThrow(orderId);

        if (order.getStatus() != OrderStatus.OPEN) {
            log.error("Cannot apply discount to non-open order {}: status={}", orderId, order.getStatus());
            throw new BusinessException("Cannot modify a closed, cancelled or refunded order");
        }

        com.sales.pos_system.pricing.entity.Discount discount = pricingService.getDiscountById(discountId);

        // Validate discount is valid (active, within date range)
        if (!discount.isValid()) {
            log.error("Discount {} is not valid", discountId);
            throw new BusinessException("Discount is not valid or has expired");
        }

        // Validate discount applies to this order
        // productId=null means basket-wide (always applies)
        // productId=specific means only that product
        boolean applies = false;
        if (discount.isBasketWide()) {
            // Basket-wide discount always applies
            applies = true;
        } else {
            // Item-specific discount - check if the product is in the order
            UUID discountProductId = discount.getProductId();
            for (OrderLine line : order.getLines()) {
                if (line.getProduct() != null && line.getProduct().getId().equals(discountProductId)) {
                    applies = true;
                    break;
                }
            }
        }

        if (!applies) {
            log.error("Discount {} does not apply to any items in order {}", discountId, orderId);
            throw new BusinessException("Discount does not apply to any items in this order");
        }

        order.setDiscount(discount);

        // Calculate and persist discount amount first (needs subtotal)
        int subtotalCents = order.getLines().stream()
                .mapToInt(line -> line.getLineTotalCents() != null ? line.getLineTotalCents() : 0)
                .sum();
        int discountAmount = calculateDiscountAmount(discount, subtotalCents);
        order.setDiscountCents(discountAmount);

        // Recalculate all order totals
        recalculateOrderTotals(order);
        order.setUpdatedAt(LocalDateTime.now());
        var savedOrder = orderRepository.save(order);
        log.info("Discount {} applied to order: {}, {} cents off", discountId, orderId, discountAmount);

        return savedOrder;
    }

    @Override
    public Order applyTaxesToOrder(UUID orderId, List<UUID> taxIds) {
        log.info("Applying {} taxes to order: {}", taxIds.size(), orderId);
        Order order = getOrderOrThrow(orderId);

        if (order.getStatus() != OrderStatus.OPEN) {
            log.error("Cannot apply taxes to non-open order {}: status={}", orderId, order.getStatus());
            throw new BusinessException("Cannot modify a closed, cancelled or refunded order");
        }

        // Load all taxes
        List<Tax> taxes = taxRepository.findAllByIdInAndIsActiveTrue(taxIds);
        if (taxes.size() != taxIds.size()) {
            log.error("Some taxes not found or inactive. Requested: {}, found: {}", taxIds.size(), taxes.size());
            throw new BusinessException("Some taxes were not found or are inactive");
        }

        // Calculate order subtotal for tax calculation
        int subtotalCents = order.getLines().stream()
                .mapToInt(OrderLine::getLineTotalCents)
                .sum();

        // Add each tax to the order
        for (Tax tax : taxes) {
            // Skip if already applied
            if (orderTaxRepository.existsByOrderIdAndTaxId(orderId, tax.getId())) {
                log.warn("Tax {} already applied to order {}, skipping", tax.getId(), orderId);
                continue;
            }

            // Calculate tax amount
            int taxAmountCents = tax.calculateTaxCents(subtotalCents);

            OrderTax orderTax = OrderTax.fromTax(tax, order);
            orderTax.setTaxAmountCents(taxAmountCents);
            order.addTax(orderTax);
            log.debug("Applied tax {} ({}) to order {}: {} cents", tax.getName(), tax.getType(), orderId, taxAmountCents);
        }

        // Recalculate all order totals
        recalculateOrderTotals(order);
        order.setUpdatedAt(LocalDateTime.now());
        var savedOrder = orderRepository.save(order);
        log.info("Taxes applied to order: {}. Total tax: {} cents", orderId, order.getTaxCents());
        return savedOrder;
    }

    @Override
    public Order removeTaxFromOrder(UUID orderId, UUID taxId) {
        log.info("Removing tax {} from order: {}", taxId, orderId);
        Order order = getOrderOrThrow(orderId);

        if (order.getStatus() != OrderStatus.OPEN) {
            log.error("Cannot remove tax from non-open order {}: status={}", orderId, order.getStatus());
            throw new BusinessException("Cannot modify a closed, cancelled or refunded order");
        }

        OrderTax orderTax = order.getTaxes().stream()
                .filter(ot -> ot.getTax().getId().equals(taxId))
                .findFirst()
                .orElseThrow(() -> {
                    log.error("Tax {} not found on order {}", taxId, orderId);
                    return new BusinessException("Tax not applied to this order");
                });

        order.removeTax(orderTax);
        orderTaxRepository.delete(orderTax);

        // Recalculate all order totals
        recalculateOrderTotals(order);
        order.setUpdatedAt(LocalDateTime.now());
        var savedOrder = orderRepository.save(order);
        log.info("Tax removed from order: {}. New total tax: {} cents", orderId, order.getTaxCents());
        return savedOrder;
    }

    @Override
    public Order applyTaxesToLine(UUID orderId, UUID lineId, List<UUID> taxIds) {
        log.info("Applying {} taxes to order line: {} on order: {}", taxIds.size(), lineId, orderId);
        Order order = getOrderOrThrow(orderId);

        if (order.getStatus() != OrderStatus.OPEN) {
            log.error("Cannot apply taxes to line on non-open order {}: status={}", orderId, order.getStatus());
            throw new BusinessException("Cannot modify a closed, cancelled or refunded order");
        }

        OrderLine orderLine = order.getLines().stream()
                .filter(line -> line.getId().equals(lineId))
                .findFirst()
                .orElseThrow(() -> {
                    log.error("Order line {} not found on order {}", lineId, orderId);
                    return new BusinessException("Order line not found on this order");
                });

        // Load all taxes
        List<Tax> taxes = taxRepository.findAllByIdInAndIsActiveTrue(taxIds);
        if (taxes.size() != taxIds.size()) {
            log.error("Some taxes not found or inactive. Requested: {}, found: {}", taxIds.size(), taxes.size());
            throw new BusinessException("Some taxes were not found or are inactive");
        }

        // Add each tax to the line
        for (Tax tax : taxes) {
            // Skip if already applied
            if (orderLineTaxRepository.existsByOrderLineIdAndTaxId(lineId, tax.getId())) {
                log.warn("Tax {} already applied to line {}, skipping", tax.getId(), lineId);
                continue;
            }

            // Calculate tax amount for this line
            int taxAmountCents = tax.calculateTaxCents(orderLine.getLineTotalCents());

            OrderLineTax lineTax = OrderLineTax.fromTax(tax, orderLine);
            lineTax.setTaxAmountCents(taxAmountCents);
            orderLine.addTax(lineTax);
            log.debug("Applied tax {} ({}) to line {}: {} cents", tax.getName(), tax.getType(), lineId, taxAmountCents);
        }

        order.setUpdatedAt(LocalDateTime.now());
        var savedOrder = orderRepository.save(order);
        log.info("Taxes applied to order line: {}", lineId);
        return savedOrder;
    }

    @Override
    public Order removeTaxFromLine(UUID orderId, UUID lineId, UUID taxId) {
        log.info("Removing tax {} from order line: {} on order: {}", taxId, lineId, orderId);
        Order order = getOrderOrThrow(orderId);

        if (order.getStatus() != OrderStatus.OPEN) {
            log.error("Cannot remove tax from line on non-open order {}: status={}", orderId, order.getStatus());
            throw new BusinessException("Cannot modify a closed, cancelled or refunded order");
        }

        OrderLine orderLine = order.getLines().stream()
                .filter(line -> line.getId().equals(lineId))
                .findFirst()
                .orElseThrow(() -> {
                    log.error("Order line {} not found on order {}", lineId, orderId);
                    return new BusinessException("Order line not found on this order");
                });

        OrderLineTax lineTax = orderLine.getTaxes().stream()
                .filter(lt -> lt.getTax().getId().equals(taxId))
                .findFirst()
                .orElseThrow(() -> {
                    log.error("Tax {} not found on line {}", taxId, lineId);
                    return new BusinessException("Tax not applied to this order line");
                });

        orderLine.removeTax(lineTax);
        orderLineTaxRepository.delete(lineTax);

        order.setUpdatedAt(LocalDateTime.now());
        var savedOrder = orderRepository.save(order);
        log.info("Tax removed from order line: {}", lineId);
        return savedOrder;
    }

    @Override
    public Order applyFeesToOrder(UUID orderId, List<UUID> feeIds) {
        log.info("Applying {} fees to order: {}", feeIds.size(), orderId);
        Order order = getOrderOrThrow(orderId);

        if (order.getStatus() != OrderStatus.OPEN) {
            log.error("Cannot apply fees to non-open order {}: status={}", orderId, order.getStatus());
            throw new BusinessException("Cannot modify a closed, cancelled or refunded order");
        }

        // Load all fees
        List<Fee> fees = feeRepository.findAllByIdInAndIsActiveTrue(feeIds);
        if (fees.size() != feeIds.size()) {
            log.error("Some fees not found or inactive. Requested: {}, found: {}", feeIds.size(), fees.size());
            throw new BusinessException("Some fees were not found or are inactive");
        }

        // Add each fee to the order
        for (Fee fee : fees) {
            // Skip if already applied
            if (orderFeeRepository.existsByOrderIdAndFeeId(orderId, fee.getId())) {
                log.warn("Fee {} already applied to order {}, skipping", fee.getId(), orderId);
                continue;
            }

            OrderFee orderFee = OrderFee.fromFee(fee, order);
            order.addFee(orderFee);
            log.debug("Applied fee {} ({}) to order {}: {} cents",
                    fee.getName(), fee.getId(), orderId, fee.getValue());
        }

        // Recalculate all order totals
        recalculateOrderTotals(order);
        order.setUpdatedAt(LocalDateTime.now());
        var savedOrder = orderRepository.save(order);
        log.info("Fees applied to order: {}. Total fees: {} cents", orderId, order.getFeeCents());
        return savedOrder;
    }

    @Override
    public Order removeFeeFromOrder(UUID orderId, UUID feeId) {
        log.info("Removing fee {} from order: {}", feeId, orderId);
        Order order = getOrderOrThrow(orderId);

        if (order.getStatus() != OrderStatus.OPEN) {
            log.error("Cannot remove fee from non-open order {}: status={}", orderId, order.getStatus());
            throw new BusinessException("Cannot modify a closed, cancelled or refunded order");
        }

        OrderFee orderFee = order.getFees().stream()
                .filter(of -> of.getFee().getId().equals(feeId))
                .findFirst()
                .orElseThrow(() -> {
                    log.error("Fee {} not found on order {}", feeId, orderId);
                    return new BusinessException("Fee not applied to this order");
                });

        order.removeFee(orderFee);
        orderFeeRepository.delete(orderFee);

        // Recalculate all order totals
        recalculateOrderTotals(order);
        order.setUpdatedAt(LocalDateTime.now());
        var savedOrder = orderRepository.save(order);
        log.info("Fee removed from order: {}. New total fees: {} cents", orderId, order.getFeeCents());
        return savedOrder;
    }

    /* ----- PRIVATE HELPER FUNCTIONS ----- */

    private void reserveStock(List<OrderLineCreateRequest> items) {
        for (OrderLineCreateRequest item : items) {
            if (item.getProductId() != null) {
                inventoryService.reserveStock(item.getProductId(), item.getQuantity());
            }
        }
    }

    private void commitStock(Collection<OrderLine> orderLines) {
        for (OrderLine orderLine : orderLines) {
            if (orderLine.getProduct() != null) {
                inventoryService.commitReservation(orderLine.getProduct().getId(), orderLine.getQuantity());
            }
        }
    }

    private Order createOrderEntity(Merchant merchant, User user) {
        Order order = new Order();
        order.setMerchant(merchant);
        order.setCreatedBy(user);
        order.setStatus(OrderStatus.OPEN);
        order.setPaymentStatus(PaymentStatus.UNPAID);
        order.setCreatedAt(LocalDateTime.now());
        order.setUpdatedAt(order.getCreatedAt());
        order.setClosedAt(null);
        return order;
    }

    private OrderLine createOrderLine(Order order, OrderLineCreateRequest item) {
        User employee = null;
        Integer unitPriceCents = null;
        ProductVariation variation = null;

        Product product = item.getProductId() != null
                ? catalogService.getProductById(item.getProductId())
                : null;

        var service = item.getServiceId() != null
                ? catalogService.getServiceById(item.getServiceId())
                : null;

        if (product != null) {
            unitPriceCents = product.getBasePrice().multiply(BigDecimal.valueOf(100)).intValue();

            // Handle variation if provided
            if (item.getVariationId() != null) {
                variation = productVariationRepository.findById(item.getVariationId())
                        .orElseThrow(() -> new ResourceNotFoundException("ProductVariation", item.getVariationId()));
                // Validate variation belongs to this product
                if (!variation.getProduct().getId().equals(product.getId())) {
                    throw new BusinessException("Variation does not belong to the specified product");
                }
                // Add price modifier to unit price
                if (variation.getPriceModifierCents() != null) {
                    unitPriceCents += variation.getPriceModifierCents();
                }
            }
        } else if (service != null) {
            // Employee is optional for service orders (walk-ins may not have assigned staff)
            if (item.getEmployeeId() != null) {
                employee = userService.getUserById(item.getEmployeeId());
            }
            unitPriceCents = service.getBasePrice().multiply(BigDecimal.valueOf(100)).intValue();
        }
        Integer lineTotal = unitPriceCents * item.getQuantity();
        OrderLine orderLine = OrderLine.builder()
                .order(order)
                .product(product)
                .service(service)
                .variation(variation)
                .employee(employee)
                .quantity(item.getQuantity())
                .unitPriceCents(unitPriceCents)
                .lineTotalCents(lineTotal)
                .build();

        return orderLine;
    }

    private List<OrderLine> createOrderLines(Order order, List<OrderLineCreateRequest> items) {
        List<OrderLine> orderLines = new ArrayList<>();
        for (OrderLineCreateRequest item : items) {
            OrderLine orderLine = createOrderLine(order, item);
            orderLines.add(orderLine);
        }
        return orderLines;
    }

    private Order getOrderOrThrow(UUID orderId) {
        return orderRepository.findDetailedById(orderId)
                .orElseThrow(() -> {
                    log.warn("Order not found: {}", orderId);
                    return new ResourceNotFoundException("Order", orderId);
                });
    }

    private Map<String, Object> buildOrderAuditData(Order order) {
        Map<String, Object> data = new HashMap<>();
        data.put("orderId", order.getId().toString());
        data.put("merchantId", order.getMerchant().getId().toString());
        data.put("status", order.getStatus().toString());
        data.put("paymentStatus", order.getPaymentStatus().toString());
        data.put("lineCount", order.getLines() != null ? order.getLines().size() : 0);
        return data;
    }

    private Map<String, Object> buildOrderLineAuditData(OrderLine line) {
        Map<String, Object> data = new HashMap<>();
        data.put("lineId", line.getId().toString());
        data.put("orderId", line.getOrder().getId().toString());
        data.put("quantity", line.getQuantity());
        data.put("unitPriceCents", line.getUnitPriceCents());
        data.put("lineTotalCents", line.getLineTotalCents());
        if (line.getProduct() != null) {
            data.put("productId", line.getProduct().getId().toString());
        }
        if (line.getService() != null) {
            data.put("serviceId", line.getService().getId().toString());
        }
        return data;
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Order> getActiveOrders(UUID merchantId, Pageable pageable) {
        log.info("Fetching active (OPEN) orders for merchant: {}", merchantId);
        return orderRepository.findByMerchantIdAndStatus(merchantId, OrderStatus.OPEN, pageable);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Order> getOrderHistory(UUID merchantId, Pageable pageable) {
        log.info("Fetching order history (CLOSED, CANCELLED, REFUNDED) for merchant: {}", merchantId);
        return orderRepository.findByMerchantIdAndStatusIn(merchantId,
                List.of(OrderStatus.CLOSED, OrderStatus.CANCELLED, OrderStatus.REFUNDED), pageable);
    }

    @Override
    public Order refundOrder(UUID orderId) {
        log.info("Refunding order: {}", orderId);
        Order order = getOrderOrThrow(orderId);

        if (order.getStatus() != OrderStatus.CLOSED) {
            log.error("Cannot refund order {}: status={}, expected CLOSED", orderId, order.getStatus());
            throw new BusinessException("Can only refund closed orders. Current status: " + order.getStatus());
        }

        Map<String, Object> dataBefore = buildOrderAuditData(order);

        order.setStatus(OrderStatus.REFUNDED);
        order.setUpdatedAt(LocalDateTime.now());
        var savedOrder = orderRepository.save(order);
        log.info("Order {} refunded successfully", orderId);

        // Audit log: order refunded
        auditService.logAction(
                order.getCreatedBy().getId(),
                "order.refunded",
                "Order",
                savedOrder.getId(),
                dataBefore,
                buildOrderAuditData(savedOrder)
        );

        return savedOrder;
    }
}
