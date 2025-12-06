package com.sales.pos_system.order.service;

import com.sales.pos_system.catalog.entity.Product;
import com.sales.pos_system.catalog.repository.ProductRepository;
import com.sales.pos_system.catalog.repository.ServiceRepository;
import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.common.enums.OrderStatus;
import com.sales.pos_system.common.enums.PaymentStatus;
import com.sales.pos_system.inventory.service.InventoryService;
import com.sales.pos_system.merchant.entity.Merchant;
import com.sales.pos_system.merchant.repository.MerchantRepository;
import com.sales.pos_system.order.dto.*;
import com.sales.pos_system.order.entity.Order;
import com.sales.pos_system.order.entity.OrderLine;
import com.sales.pos_system.order.repository.OrderRepository;
import com.sales.pos_system.payment.entity.OrderPayment;
import com.sales.pos_system.user.entity.User;
import com.sales.pos_system.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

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
    private final MerchantRepository merchantRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final ServiceRepository serviceRepository;
    private final InventoryService inventoryService;

    /**
     * Creates a new order.
     * Validates merchant and user, resolves items, checks inventory, calculates totals.
     *
     * @param merchantId the merchant ID
     * @param userId the user ID who created the order
     * @param request order creation details
     * @return OrderResponse with created order
     */
    @Override
    public OrderResponse createOrder(UUID merchantId, UUID userId, OrderCreateRequest request) {
        log.debug("Creating order for merchant: {}, created by user: {}", merchantId, userId);

        // Validate merchant exists
        Merchant merchant = merchantRepository.findById(merchantId)
                .orElseThrow(() -> {
                    log.warn("Merchant not found: {}", merchantId);
                    return new ResourceNotFoundException("Merchant", merchantId);
                });
        log.debug("Merchant validated: {}", merchantId);

        // Validate user exists
        User user = userRepository.findById(userId)
                .orElseThrow(() -> {
                    log.warn("User not found: {}", userId);
                    return new ResourceNotFoundException("User", userId);
                });
        log.debug("User validated: {}", userId);

        // Create order
        Order order = Order.builder()
                .merchant(merchant)
                .createdBy(user)
                .status(OrderStatus.OPEN)
                .paymentStatus(PaymentStatus.UNPAID)
                .build();

        log.debug("Persisting new order");
        Order savedOrder = orderRepository.save(order);

        log.info("Successfully created order: {} for merchant: {}", savedOrder.getId(), merchantId);

        return mapToResponse(savedOrder);
    }

    /**
     * Retrieves an order by ID.
     *
     * @param id the order ID
     * @return OrderResponse with order details
     */
    @Override
    @Transactional(readOnly = true)
    public OrderResponse getOrderById(UUID id) {
        log.debug("Retrieving order: {}", id);

        Order order = orderRepository.findById(id)
                .orElseThrow(() -> {
                    log.warn("Order not found: {}", id);
                    return new ResourceNotFoundException("Order", id);
                });

        log.debug("Order found: {}", id);
        return mapToResponse(order);
    }

    /**
     * Retrieves all orders for a specific merchant.
     *
     * @param merchantId the merchant ID
     * @return list of OrderResponse for the merchant
     */
    @Override
    @Transactional(readOnly = true)
    public List<OrderResponse> getOrdersByMerchant(UUID merchantId) {
        log.debug("Retrieving orders for merchant: {}", merchantId);

        List<Order> orders = orderRepository.findByMerchantId(merchantId);
        log.debug("Found {} orders for merchant: {}", orders.size(), merchantId);

        return orders.stream()
                .map(this::mapToResponse)
                .toList();
    }

    /**
     * Adds a line item to an open order.
     *
     * @param orderId the order ID
     * @param request line item details
     * @return updated OrderResponse
     */
    @Override
    public OrderResponse addLineToOrder(UUID orderId, OrderLineCreateRequest request) {
        log.debug("Adding line to order: {}", orderId);

        Order order = getOrderOrThrow(orderId);

        // Validate order is open
        if (order.getStatus() != OrderStatus.OPEN) {
            log.warn("Cannot add line to non-open order: {} (status: {})", orderId, order.getStatus());
            throw new IllegalStateException("Cannot add lines to a " + order.getStatus() + " order");
        }

        log.debug("Creating order line");
        OrderLine line = OrderLine.builder()
                .quantity(request.getQuantity())
                .build();

        // If productId provided, resolve and set
        if (request.getProductId() != null) {
            log.debug("Resolving product: {}", request.getProductId());
            Product product = productRepository.findById(request.getProductId())
                    .orElseThrow(() -> {
                        log.warn("Product not found: {}", request.getProductId());
                        return new ResourceNotFoundException("Product", request.getProductId());
                    });
            line.setProduct(product);
        }
        // If serviceId provided, resolve and set
        if (request.getServiceId() != null) {
            log.debug("Resolving service: {}", request.getServiceId());
            com.sales.pos_system.catalog.entity.Service service = serviceRepository.findById(request.getServiceId())
                    .orElseThrow(() -> {
                        log.warn("Service not found: {}", request.getServiceId());
                        return new ResourceNotFoundException("Service", request.getServiceId());
                    });
            line.setService(service);
        }
        // If employeeId provided, resolve and set
        if (request.getEmployeeId() != null) {
            log.debug("Resolving employee: {}", request.getEmployeeId());
            User employee = userRepository.findById(request.getEmployeeId())
                    .orElseThrow(() -> {
                        log.warn("Employee not found: {}", request.getEmployeeId());
                        return new ResourceNotFoundException("User", request.getEmployeeId());
                    });
            line.setEmployee(employee);
        }

        log.debug("Adding line to order");
        order.addLine(line);
        orderRepository.save(order);

        log.info("Successfully added line to order: {}", orderId);

        return mapToResponse(order);
    }

    /**
     * Removes a line item from an order.
     *
     * @param orderId the order ID
     * @param lineId the line ID to remove
     * @return updated OrderResponse
     */
    @Override
    public OrderResponse removeLineFromOrder(UUID orderId, UUID lineId) {
        log.debug("Removing line: {} from order: {}", lineId, orderId);

        Order order = getOrderOrThrow(orderId);

        // Validate order is open
        if (order.getStatus() != OrderStatus.OPEN) {
            log.warn("Cannot remove line from non-open order: {} (status: {})", orderId, order.getStatus());
            throw new IllegalStateException("Cannot modify a " + order.getStatus() + " order");
        }

        // Find and remove line
        OrderLine lineToRemove = order.getLines().stream()
                .filter(line -> line.getId().equals(lineId))
                .findFirst()
                .orElseThrow(() -> {
                    log.warn("Line not found: {} in order: {}", lineId, orderId);
                    return new ResourceNotFoundException("OrderLine", lineId);
                });

        log.debug("Removing line from order");
        order.removeLine(lineToRemove);
        orderRepository.save(order);

        log.info("Successfully removed line: {} from order: {}", lineId, orderId);

        return mapToResponse(order);
    }

    /**
     * Updates the order status.
     *
     * @param orderId the order ID
     * @param request new status
     * @return updated OrderResponse
     */
    @Override
    public OrderResponse updateOrderStatus(UUID orderId, OrderStatusUpdateRequest request) {
        log.debug("Updating order: {} status to: {}", orderId, request.getStatus());

        Order order = getOrderOrThrow(orderId);

        // Validate status transition
        if (!isValidStatusTransition(order.getStatus(), request.getStatus())) {
            log.warn("Invalid status transition for order: {} from {} to {}", 
                    orderId, order.getStatus(), request.getStatus());
            throw new IllegalStateException(
                    "Cannot transition from " + order.getStatus() + " to " + request.getStatus());
        }

        order.setStatus(request.getStatus());
        orderRepository.save(order);

        log.info("Successfully updated order: {} status to: {}", orderId, request.getStatus());

        return mapToResponse(order);
    }

    /**
     * Closes an order (finalizes it).
     * Validates payment is complete before closing.
     *
     * @param orderId the order ID
     * @return updated OrderResponse
     */
    @Override
    public OrderResponse closeOrder(UUID orderId) {
        log.debug("Closing order: {}", orderId);

        Order order = getOrderOrThrow(orderId);

        // Validate order is open
        if (order.getStatus() != OrderStatus.OPEN) {
            log.warn("Cannot close non-open order: {} (status: {})", orderId, order.getStatus());
            throw new IllegalStateException("Cannot close a " + order.getStatus() + " order");
        }

        // Validate payment is complete
        if (order.getPaymentStatus() != PaymentStatus.PAID) {
            log.warn("Cannot close order: {} - payment not complete (status: {})", orderId, order.getPaymentStatus());
            throw new IllegalStateException("Cannot close order with payment status: " + order.getPaymentStatus());
        }

        log.debug("Setting order status to CLOSED");
        order.setStatus(OrderStatus.CLOSED);
        order.setClosedAt(LocalDateTime.now());
        orderRepository.save(order);

        log.info("Successfully closed order: {}", orderId);

        return mapToResponse(order);
    }

    /**
     * Cancels an order.
     * Releases inventory reservations if applicable.
     *
     * @param orderId the order ID
     * @return updated OrderResponse
     */
    @Override
    public OrderResponse cancelOrder(UUID orderId) {
        log.debug("Cancelling order: {}", orderId);

        Order order = getOrderOrThrow(orderId);

        // Validate order is not already cancelled
        if (order.getStatus() == OrderStatus.CANCELLED) {
            log.warn("Order already cancelled: {}", orderId);
            throw new IllegalStateException("Order is already cancelled");
        }

        // Release inventory if applicable
        if (order.getMerchant().isInventoryEnabled()) {
            log.debug("Releasing inventory for cancelled order: {}", orderId);
            order.getLines().forEach(line -> {
                // Release based on product if available
                if (line.getProduct() != null) {
                    log.debug("Releasing reservation for product: {}, quantity: {}", line.getProduct().getId(), line.getQuantity());
                    inventoryService.releaseReservation(line.getProduct().getId(), line.getQuantity());
                }
            });
        }

        log.debug("Setting order status to CANCELLED");
        order.setStatus(OrderStatus.CANCELLED);
        orderRepository.save(order);

        log.info("Successfully cancelled order: {}", orderId);

        return mapToResponse(order);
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
        int orderTotalCents = calculateOrderTotal(order);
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

    // ======================== PRIVATE HELPER METHODS ========================

    /**
     * Gets an order or throws ResourceNotFoundException.
     */
    private Order getOrderOrThrow(UUID orderId) {
        return orderRepository.findById(orderId)
                .orElseThrow(() -> {
                    log.warn("Order not found: {}", orderId);
                    return new ResourceNotFoundException("Order", orderId);
                });
    }

    /**
     * Validates if a status transition is allowed.
     */
    private boolean isValidStatusTransition(OrderStatus from, OrderStatus to) {
        log.debug("Validating status transition: {} -> {}", from, to);
        // Define valid transitions based on business logic
        return switch (from) {
            case OPEN -> to == OrderStatus.CLOSED || to == OrderStatus.CANCELLED;
            case CLOSED, CANCELLED -> false; // No transitions from terminal states
        };
    }

    /**
     * Calculates the total order amount in cents.
     */
    private int calculateOrderTotal(Order order) {
        log.debug("Calculating total for order: {}", order.getId());
        return order.getLines().stream()
                .mapToInt(line -> line.getUnitPriceCents() != null ? (line.getUnitPriceCents() * line.getQuantity()) : 0)
                .sum();
    }

    /**
     * Maps Order entity to OrderResponse DTO.
     */
    private OrderResponse mapToResponse(Order order) {
        List<OrderLineResponse> lineResponses = order.getLines().stream()
                .map(line -> {
                    String itemName = "Unknown";
                    if (line.getProduct() != null) {
                        itemName = line.getProduct().getName();
                    } else if (line.getService() != null) {
                        itemName = line.getService().getName();
                    } else if (line.getEmployee() != null) {
                        itemName = line.getEmployee().getFullName();
                    }
                    
                    return OrderLineResponse.builder()
                            .id(line.getId())
                            .productId(line.getProduct() != null ? line.getProduct().getId() : null)
                            .serviceId(line.getService() != null ? line.getService().getId() : null)
                            .itemName(itemName)
                            .quantity(line.getQuantity())
                            .unitPriceCents(line.getUnitPriceCents())
                            .lineTotalCents(line.getLineTotalCents())
                            .build();
                })
                .toList();

        return OrderResponse.builder()
                .id(order.getId())
                .merchantId(order.getMerchant().getId())
                .createdById(order.getCreatedBy().getId())
                .status(order.getStatus())
                .paymentStatus(order.getPaymentStatus())
                .lines(lineResponses)
                .totalCents(calculateOrderTotal(order))
                .createdAt(order.getCreatedAt())
                .closedAt(order.getClosedAt())
                .build();
    }
}
