package com.sales.pos_system.order.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sales.pos_system.audit.service.AuditService;
import com.sales.pos_system.catalog.entity.Product;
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
import com.sales.pos_system.payment.entity.OrderPayment;
import com.sales.pos_system.pricing.dto.PricingResponse;
import com.sales.pos_system.pricing.entity.TaxRate;
import com.sales.pos_system.pricing.service.PricingService;
import com.sales.pos_system.user.service.UserService;
import com.sales.pos_system.user.entity.User;


import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Order service handling order lifecycle and payment integration.
 * Connected to frontend for order management.
 * Integrates with PaymentService for payment processing.
 */
@Service
@RequiredArgsConstructor
@Transactional
@Slf4j
public class OrderServiceImpl implements OrderService {

    private final OrderRepository orderRepository;
    private final OrderLineRepository orderLineRepository;
    private final CatalogService catalogService;
    private final InventoryService inventoryService;
    private final MerchantService merchantService;
    private final UserService userService;
    private final PricingService pricingService;
    private final OrderValidator orderValidator;
    private final AuditService auditService;


    /**
     * Creates a new order.
     * Validates merchant and user, resolves items, checks inventory, calculates totals.
     *
     * @param merchantId the merchant ID
     * @param userId the user ID who created the order
     * @param request order creation details
     * @return Created Order
     */

    @Override
    public Order createOrder(UUID merchantId, UUID userId, OrderCreateRequest request) {
        Merchant merchant = merchantService.getMerchantById(merchantId);
        User user = userService.getUserById(userId);
        if (!user.getMerchant().getId().equals(merchant.getId())){
            throw new BusinessException("User does not belong to this merchang");
        }
        if (request.getItems().isEmpty()) {
            throw new BusinessException("Order must contain at least one item.");
        }
        for (OrderLineCreateRequest line : request.getItems()) {
            orderValidator.validateOrderLineRequest(line);
        }

        orderValidator.resolveAndValidateProductsServices(merchant, request.getItems());
        orderValidator.validateDuplicateItems(request.getItems());
        if(merchantService.isInventoryEnabled(merchantId)){
            reserveStock(request.getItems());
        }
        Order order = createOrderEntity(merchant, user);

        var savedOrder = orderRepository.save(order);

        List<OrderLine> orderLines = createOrderLines(savedOrder, request.getItems());
        
        for(OrderLine orderLine : orderLines){
            var savedOrderLine = orderLineRepository.save(orderLine);
            order.addLine(savedOrderLine);
            
        }
        savedOrder.setLines(orderLines);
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

    /**
     * Retrieves an order by ID.
     *
     * @param id the order ID
     * @return Order
     */
    @Override
    @Transactional(readOnly = true)
    public Order getOrderById(UUID id) {
        Order order = getOrderOrThrow(id);
        return order;
    }

    /**
     * Retrieves all orders for a specific merchant.
     *
     * @param merchantId the merchant ID
     * @return list of Order for the merchant
     */
    @Override
    @Transactional(readOnly = true)
    public List<Order> getOrdersByMerchant(UUID merchantId) {
        Merchant merchant = merchantService.getMerchantById(merchantId);
        return orderRepository.findByMerchantId(merchant.getId()).stream()
            .toList();
    }

    /**
     * Adds a line item to an open order.
     *
     * @param orderId the order ID
     * @param request line item details
     * @return updated Order
     */
    @Override
    public Order addLineToOrder(UUID orderId, UUID merchantId, OrderLineCreateRequest request) {
        orderValidator.validateOrderLineRequest(request);
        Merchant merchant = merchantService.getMerchantById(merchantId);
        Order order = getOrderOrThrow(orderId);
        if (!order.getMerchant().getId().equals(merchant.getId())){
            throw new BusinessException("Order does not belong to this merchant");
        }

        if (order.getStatus() != OrderStatus.OPEN || order.getPaymentStatus() == PaymentStatus.PAID) {
            throw new BusinessException("Cannot modify a closed, cancelled or paid order.");
        }

        orderValidator.resolveAndValidateProductService(merchant, request);

        orderValidator.validateNoDuplicateLine(order, request);

        if (request.getProductId() != null && merchantService.isInventoryEnabled(order.getMerchant().getId())){
            inventoryService.reserveStock(request.getProductId(), request.getQuantity());
        }
        OrderLine orderLine = createOrderLine(order, request);
        var savedOrderLine = orderLineRepository.save(orderLine);
        order.addLine(savedOrderLine);
        var savedOrder = orderRepository.save(order);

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
     /**
     * Removes a line item from an order.
     *
     * @param orderId the order ID
     * @param lineId the line ID to remove
     * @return updated Order
     */
    public Order removeLineFromOrder(UUID orderId, UUID lineId) {
        Order order = getOrderOrThrow(orderId);

        OrderLine orderLine = orderLineRepository.findById(lineId)
            .orElseThrow(() -> new ResourceNotFoundException("Order line", lineId));

        if (order.getStatus() != OrderStatus.OPEN || order.getPaymentStatus() == PaymentStatus.PAID) {
            throw new BusinessException("Cannot modify a closed, cancelled or paid order.");
        }

        if (!order.getLines().contains(orderLine)) {
            throw new BusinessException("Order line does not belong to the specified Order.");
        }

        if (orderLine.getProduct() != null && merchantService.isInventoryEnabled(order.getMerchant().getId())){
            inventoryService.releaseReservation(orderLine.getProduct().getId(), orderLine.getQuantity());
        }

        Map<String, Object> lineDataBefore = buildOrderLineAuditData(orderLine);

        order.removeLine(orderLine);
        orderLineRepository.delete(orderLine);
        var savedOrder = orderRepository.save(order);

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

    /**
     * Updates the order status.
     *
     * @param orderId the order ID
     * @param request new status
     * @return updated Order
     */
    @Override
    public Order updateOrderStatus(UUID orderId, OrderStatusUpdateRequest request) {
        Order order = getOrderOrThrow(orderId);

        order.setStatus(request.getStatus());
        order.setUpdatedAt(LocalDateTime.now());
        var savedOrder = orderRepository.save(order);
        return savedOrder;
    }

    /**
     * Closes an order (finalizes it).
     * Validates payment is complete before closing.
     *
     * @param orderId the order ID
     * @return updated Order
     */
    @Override
    public Order closeOrder(UUID orderId) {
        Order order = getOrderOrThrow(orderId);
        if (order.getStatus() != OrderStatus.OPEN || order.getPaymentStatus() != PaymentStatus.PAID) {
            throw new BusinessException("Cannot close a closed, cancelled or unpaid order.");
        }

        if (order.getLines().isEmpty()){
            throw new BusinessException("Cannot close an empty order");
        }

        Map<String, Object> dataBefore = buildOrderAuditData(order);

        if(merchantService.isInventoryEnabled(order.getMerchant().getId())){
            commitStock(order.getLines());
        }
        order.setStatus(OrderStatus.CLOSED);
        order.setUpdatedAt(LocalDateTime.now());
        order.setClosedAt(order.getUpdatedAt());
        var savedOrder = orderRepository.save(order);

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

    /**
     * Cancels an order.
     * Releases inventory reservations if applicable.
     *
     * @param orderId the order ID
     * @return updated Order
     */
    @Override
    public Order cancelOrder(UUID orderId) {
        Order order = getOrderOrThrow(orderId);

        if (order.getStatus() == OrderStatus.CANCELLED || order.getStatus() == OrderStatus.CLOSED) {
            throw new BusinessException("Order is already cancelled or closed.");
        }

        Map<String, Object> dataBefore = buildOrderAuditData(order);

        if (merchantService.isInventoryEnabled(order.getMerchant().getId())){
            for (OrderLine orderline : order.getLines()){
                if(orderline.getProduct() != null ){
                    inventoryService.releaseReservation(orderline.getProduct().getId(), orderline.getQuantity());
                }
            }
        }
        order.setStatus(OrderStatus.CANCELLED);
        order.setUpdatedAt(LocalDateTime.now());
        order.setClosedAt(order.getUpdatedAt());
        var savedOrder = orderRepository.save(order);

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

    
    /**
     * Records a payment for an order.
     * Updates order payment status based on total paid vs order total.
     * This is called by the PaymentService when a payment is confirmed.
     *
     * @param orderId the order ID
     * @param paymentId the payment ID (for reference)
     * @param amountCents amount paid in cents
     */
    @Override
    public void recordPayment(UUID orderId, UUID paymentId, int amountCents) {
        log.debug("Recording payment: {} for order: {}, amount: {} cents", paymentId, orderId, amountCents);

        Order order = getOrderOrThrow(orderId);

        // Calculate total paid
        long totalPaidCents = order.getPayments().stream()
                .mapToLong(OrderPayment::getAmountCents)
                .sum();

        log.debug("Total paid for order: {}: {} cents", orderId, totalPaidCents + amountCents);

        // Update payment status
        PricingResponse orderTotal = pricingService.computeTotals(order.getMerchant().getId(), order.getLines());
        if ((totalPaidCents + amountCents) >= orderTotal.getTotalCents().multiply(BigDecimal.valueOf(100)).intValue()) {
            log.debug("Order: {} fully paid, updating payment status to PAID", orderId);
            order.setPaymentStatus(PaymentStatus.PAID);
        } else {
            log.debug("Order: {} partially paid, updating payment status to PARTIALLY_PAID", orderId);
            order.setPaymentStatus(PaymentStatus.PARTIALLY_PAID);
        }

        orderRepository.save(order);
        log.info("Successfully recorded payment for order: {}", orderId);
    }
    /* ----- PRIVATE HELPER FUNCTIONS ----- */
    
    private void reserveStock(List<OrderLineCreateRequest> items) {
        for (OrderLineCreateRequest item : items) {
            if (item.getProductId() != null){
               inventoryService.reserveStock(item.getProductId(), item.getQuantity()); 
            }
        }
    }
    private void commitStock(List<OrderLine> orderLines){
        for (OrderLine orderLine : orderLines){
            if (orderLine.getProduct() != null){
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

    private OrderLine createOrderLine(Order order, OrderLineCreateRequest item){
        User employee = null;
        TaxRate taxRate = null;
        Integer unitPriceCents = null;

        Product product = item.getProductId() != null
            ? catalogService.getProductById(item.getProductId())
            : null;

        var service = item.getServiceId() != null
            ? catalogService.getServiceById(item.getServiceId())
            : null;

        if (product != null) {
            taxRate = product.getTaxRate();
            unitPriceCents = product.getBasePrice().intValue();
        }
        else if (service != null) {
            taxRate = service.getTaxRate();
            employee = userService.getUserById(item.getEmployeeId());
            unitPriceCents = service.getBasePrice().intValue();
        }
        Integer lineTotal = unitPriceCents * item.getQuantity(); // TEMPORARY MUST BE CHANGED
        OrderLine orderLine = OrderLine.builder()
            .order(order)
            .product(product)
            .service(service)
            .employee(employee)
            .quantity(item.getQuantity())
            .unitPriceCents(unitPriceCents)
            .taxRate(taxRate)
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
}
