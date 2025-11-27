package com.sales.pos_system.order.service;

import com.sales.pos_system.catalog.dto.ProductResponse;
import com.sales.pos_system.catalog.repository.ProductRepository;
import com.sales.pos_system.catalog.repository.ServiceRepository;
import com.sales.pos_system.catalog.service.CatalogService;
import com.sales.pos_system.common.enums.OrderStatus;
import com.sales.pos_system.common.enums.PaymentStatus;
import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.inventory.service.InventoryService;
import com.sales.pos_system.merchant.service.MerchantService;
import com.sales.pos_system.merchant.dto.MerchantResponse;
import com.sales.pos_system.merchant.repository.MerchantRepository;
import com.sales.pos_system.order.dto.*;
import com.sales.pos_system.order.entity.Order;
import com.sales.pos_system.order.entity.OrderLine;
import com.sales.pos_system.order.repository.OrderLineRepository;
import com.sales.pos_system.order.repository.OrderRepository;
import com.sales.pos_system.pricing.service.PricingService;
import com.sales.pos_system.pricing.dto.PricingLineItem;
import com.sales.pos_system.pricing.dto.PricingResponse;
import com.sales.pos_system.pricing.repository.TaxRateRepository;
import com.sales.pos_system.user.service.UserService;
import com.sales.pos_system.user.dto.UserResponse;
import com.sales.pos_system.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.function.Function;
import java.util.Arrays;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class OrderServiceImpl implements OrderService {

    private final OrderRepository orderRepository;
    private final OrderLineRepository orderLineRepository;
    private final MerchantRepository merchantRepository;
    private final ProductRepository productRepository;
    private final ServiceRepository serviceRepository;
    private final TaxRateRepository taxRateRepository;
    private final UserRepository userRepository;
    private final CatalogService catalogService;
    private final PricingService pricingService;
    private final InventoryService inventoryService;
    private final MerchantService merchantService;
    private final UserService userService;

    @Override
    public OrderResponse createOrder(UUID merchantId, UUID userId, OrderCreateRequest request) {
        // TODO: Implement order creation
        // 1. Validate merchant and user
        // need to catch exceptions at the controller level
       validateMerchant(merchantId);
       validateUser(userId);
        // 2. Resolve items via CatalogService
        resolveAndValidateProducts(request.getItems());
        // 3. Check inventory if enabled via MerchantService
        checkInventoryEnabled(merchantId);
        // 4. Reserve stock via InventoryService
        reserveStock(request.getItems());
        // 5. Calculate totals via PricingService
        // 6. Persist order and return response
        Order order = createOrderEntity(merchantId, userId);
        List<OrderLine> orderLines = createOrderLines(order, request.getItems());
    
        for(OrderLine orderLine : orderLines){
            order.addLine(orderLine);
        }
        orderRepository.save(order);

        return mapToOrderResponse(order);
        //throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    @Transactional(readOnly = true)
    public OrderResponse getOrderById(UUID id) {
        Order order = orderRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Order", id));
            
        return mapToOrderResponse(order);
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrderResponse> getOrdersByMerchant(UUID merchantId) {
        return orderRepository.findByMerchantId(merchantId).stream()
            .map(this::mapToOrderResponse)
            .toList();
    }

    @Override
    public OrderResponse addLineToOrder(UUID orderId, OrderLineCreateRequest request) {
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));

        OrderLine orderLine = createOrderLine(order, request);
        order.addLine(orderLine);
        orderRepository.save(order);
        return mapToOrderResponse(order);
        //throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public OrderResponse removeLineFromOrder(UUID orderId, UUID lineId) {
        // TODO: Implement
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));

        OrderLine orderLine = orderLineRepository.findById(lineId)
            .orElseThrow(() -> new ResourceNotFoundException("OrderLine", lineId));

        order.removeLine(orderLine);
        orderRepository.save(order);
        return mapToOrderResponse(order);
        //throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public OrderResponse updateOrderStatus(UUID orderId, OrderStatusUpdateRequest request) {
        // TODO: Implement
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));

        order.setStatus(request.getStatus());
        orderRepository.save(order);
        return mapToOrderResponse(order);
        //throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public OrderResponse closeOrder(UUID orderId) {
        // TODO: Implement
        // 1. Verify payment is complete
        // 2. Commit inventory reservations
        // 3. Update status to CLOSED
        // 4. Set closedAt timestamp
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public OrderResponse cancelOrder(UUID orderId) {
        // TODO: Implement
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));
        // 1. Release inventory reservations
        for (OrderLine orderline : order.getLines()){
            inventoryService.releaseReservation(orderline.getProduct().getId(), orderline.getQuantity());
        }
        // 2. Update status to CANCELLED
        order.setStatus(OrderStatus.CANCELLED);
        orderRepository.save(order);
        return mapToOrderResponse(order);
        //throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public void recordPayment(UUID orderId, UUID paymentId, int amountCents) {
        // TODO: Implement
        // Update payment_status based on total paid vs order total
        throw new UnsupportedOperationException("Not yet implemented");
    }

    private OrderResponse mapToOrderResponse(Order order) {
        List<OrderLineResponse> lineResponses = new ArrayList<>();
        for (OrderLine line : order.getLines()){
            OrderLineResponse lineResponse = mapToOrderLineResponse(line);
            lineResponses.add(lineResponse);
        }
        List<PricingLineItem> pricingItems = buildPricingLineItems(
            lineResponses,
            lineResponse -> lineResponse.getProductId(),
            lineResponse -> lineResponse.getQuantity()
        );
        PricingResponse total = pricingService.computeTotals(order.getMerchant().getId(), pricingItems);

        return OrderResponse.builder()
            .id(order.getId())
            .merchantId(order.getMerchant().getId())
            .createdById(order.getCreatedBy().getId())
            .status(order.getStatus())
            .lines(lineResponses)
            .paymentStatus(order.getPaymentStatus())
            .totalCents(total.getTotalCents())
            .createdAt(order.getCreatedAt())
            .closedAt(order.getClosedAt())
            .build();
    }

    private OrderLineResponse mapToOrderLineResponse(OrderLine line){
        return OrderLineResponse.builder()
        .id(line.getId())
        .productId(line.getProduct().getId())
        .serviceId(line.getService().getId())
        .itemName(line.toString())
        .quantity(line.getQuantity())
        .unitPriceCents(line.getUnitPriceCents())
        .lineTotalCents(line.getLineTotalCents())
        .build();
    }

    private MerchantResponse validateMerchant(UUID merchantId) {
        return merchantService.getMerchantById(merchantId);
    }

    private UserResponse validateUser(UUID userId) {
        return userService.getUserById(userId);
    }

    private void resolveAndValidateProducts(List<OrderLineCreateRequest> items) {
        for (OrderLineCreateRequest item : items) {
            ProductResponse product = catalogService.getProductById(item.getProductId());
            if (product == null) {
                throw new ResourceNotFoundException("Product", item.getProductId());
            }
        }
    }

    private void checkInventoryEnabled(UUID merchantId) {
        if (!merchantService.isInventoryEnabled(merchantId)) {
            throw new UnsupportedOperationException("Inventory not enabled for merchant with ID " + merchantId);
        }
    }

    private void reserveStock(List<OrderLineCreateRequest> items) {
        for (OrderLineCreateRequest item : items) {
            inventoryService.reserveStock(item.getProductId(), item.getQuantity());
        }
    }

    private <T> PricingLineItem buildPricingLineItem(
        T item,
        Function<T, UUID> productIdExtractor,
        Function<T, Integer> quantityExtractor
    ) {
        ProductResponse productResponse = catalogService.getProductById(productIdExtractor.apply(item));
        PricingLineItem pricingLineItem = PricingLineItem.builder()
            .itemId(productIdExtractor.apply(item))
            .quantity(quantityExtractor.apply(item))
            .unitPriceCents(productResponse.getBasePrice().multiply(new BigDecimal(100)).intValue())
            .taxRateId(productResponse.getTaxRateId())
            .build();
        return pricingLineItem;
    }

    private <T> List<PricingLineItem> buildPricingLineItems(
        List<T> items,
        Function<T, UUID> productIdExtractor,
        Function<T, Integer> quantityExtractor
    ) {
        List<PricingLineItem> pricingItems = new ArrayList<>();
        for (T item : items) {
            PricingLineItem pricingLineItem = buildPricingLineItem(item, productIdExtractor, quantityExtractor);
            pricingItems.add(pricingLineItem);
        }
        return pricingItems;
    }

    private Order createOrderEntity(UUID merchantId, UUID userId) {
        var merchant = merchantRepository.findById(merchantId)
            .orElseThrow(() -> new ResourceNotFoundException("Merchant", merchantId));
        var user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: ", userId));

        Order order = new Order();
        order.setMerchant(merchant);
        order.setCreatedBy(user);
        order.setStatus(OrderStatus.OPEN);
        order.setPaymentStatus(PaymentStatus.UNPAID);
        order.setCreatedAt(LocalDateTime.now());
        order.setUpdatedAt(null);
        order.setClosedAt(null);
        return order;
    }

    private OrderLine createOrderLine(Order order, OrderLineCreateRequest item){
        ProductResponse productResponse = catalogService.getProductById(item.getProductId());
            PricingLineItem pricingItem = buildPricingLineItem(
                item,
                OrderLineCreateRequest::getProductId,
                OrderLineCreateRequest::getQuantity
            );
            List<PricingLineItem> pricingItemsList = Arrays.asList(pricingItem);
            PricingResponse total = pricingService.computeTotals(order.getMerchant().getId(), pricingItemsList);
            
            var product = productRepository.findById(item.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Product", item.getProductId()));

            var service = serviceRepository.findById(item.getServiceId())
                .orElseThrow(() -> new ResourceNotFoundException("Service", item.getServiceId()));

            var employee = userRepository.findById(item.getEmployeeId())
                .orElseThrow(() -> new ResourceNotFoundException("User with ID  " + item.getEmployeeId() + " not found"));

            var taxRate = taxRateRepository.findById(productResponse.getTaxRateId())
                .orElseThrow(() -> new ResourceNotFoundException("Tax rate with ID  " + productResponse.getTaxRateId() + " not found"));
            
            OrderLine orderLine = OrderLine.builder()
                .order(order)
                .product(product)
                .service(service)
                .employee(employee)
                .quantity(item.getQuantity())
                .unitPriceCents(productResponse.getBasePrice().
                    multiply(new BigDecimal(100)).intValue()) // convert big decimal to cents
                .taxRate(taxRate)
                .lineTotalCents(total.getSubtotalCents())
                .build();
            orderLineRepository.save(orderLine);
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
}
