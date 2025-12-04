package com.sales.pos_system.order.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sales.pos_system.catalog.dto.CatalogItemInfo;
import com.sales.pos_system.catalog.dto.ProductResponse;
import com.sales.pos_system.catalog.dto.ServiceResponse;
import com.sales.pos_system.catalog.repository.ProductRepository;
import com.sales.pos_system.catalog.repository.ServiceRepository;
import com.sales.pos_system.catalog.entity.Product;
import com.sales.pos_system.catalog.service.CatalogService;
import com.sales.pos_system.common.enums.OrderStatus;
import com.sales.pos_system.common.enums.PaymentStatus;
import com.sales.pos_system.common.exception.BusinessException;
import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.inventory.service.InventoryService;
import com.sales.pos_system.merchant.dto.MerchantResponse;
import com.sales.pos_system.merchant.repository.MerchantRepository;
import com.sales.pos_system.merchant.service.MerchantService;
import com.sales.pos_system.order.dto.*;
import com.sales.pos_system.order.entity.*;
import com.sales.pos_system.order.repository.*;
import com.sales.pos_system.payment.dto.PaymentResponse;
import com.sales.pos_system.payment.service.PaymentService;
import com.sales.pos_system.pricing.dto.PricingLineItem;
import com.sales.pos_system.pricing.dto.PricingResponse;
import com.sales.pos_system.pricing.repository.TaxRateRepository;
import com.sales.pos_system.pricing.service.PricingService;
import com.sales.pos_system.pricing.entity.TaxRate;
import com.sales.pos_system.user.dto.UserResponse;
import com.sales.pos_system.user.repository.UserRepository;
import com.sales.pos_system.user.service.UserService;
import com.sales.pos_system.user.entity.User;

import lombok.RequiredArgsConstructor;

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
    private final PaymentService paymentService;
    private final InventoryService inventoryService;
    private final MerchantService merchantService;
    private final UserService userService;

    @Override
    public OrderResponse createOrder(UUID merchantId, UUID userId, OrderCreateRequest request) {
        validateMerchant(merchantId);
        validateUser(userId);
        resolveAndValidateProductsServices(request.getItems());
        checkInventoryEnabled(merchantId);
        reserveStock(request.getItems());
        Order order = createOrderEntity(merchantId, userId);
        List<OrderLine> orderLines = createOrderLines(order, request.getItems());
    
        for(OrderLine orderLine : orderLines){
            order.addLine(orderLine);
        }
        orderRepository.save(order);

        return mapToOrderResponse(order);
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

        if (order.getStatus() != OrderStatus.OPEN || order.getPaymentStatus() == PaymentStatus.PAID) {
            throw new BusinessException("Cannot modify a closed, cancelled or paid order.");
        }

        if (request.getProductId() != null){
            inventoryService.reserveStock(request.getProductId(), request.getQuantity());
        }
        OrderLine orderLine = createOrderLine(order, request);
        order.addLine(orderLine);
        orderLineRepository.save(orderLine);
        orderRepository.save(order);
        return mapToOrderResponse(order);
    }

    @Override
    public OrderResponse removeLineFromOrder(UUID orderId, UUID lineId) {
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));

        OrderLine orderLine = orderLineRepository.findById(lineId)
            .orElseThrow(() -> new ResourceNotFoundException("Order line", lineId));

        if (!order.getLines().contains(orderLine)) {
            throw new BusinessException("Order line does not belong to the specified Order.");
        }
        
        if (order.getStatus() != OrderStatus.OPEN || order.getPaymentStatus() == PaymentStatus.PAID) {
            throw new BusinessException("Cannot modify a closed, cancelled or paid order.");
        }

        if (orderLine.getProduct().getId() != null){
            inventoryService.releaseReservation(orderLine.getProduct().getId(), orderLine.getQuantity());
        }
        order.removeLine(orderLine);
        orderLineRepository.delete(orderLine);
        orderRepository.save(order);
        return mapToOrderResponse(order);
    }

    @Override
    public OrderResponse updateOrderStatus(UUID orderId, OrderStatusUpdateRequest request) {
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));

        order.setStatus(request.getStatus());
        order.setUpdatedAt(LocalDateTime.now());
        orderRepository.save(order);
        return mapToOrderResponse(order);
    }

    @Override
    public OrderResponse closeOrder(UUID orderId) {
        Order order = orderRepository.findById(orderId).
            orElseThrow(() -> new ResourceNotFoundException("Order", orderId));
        if (order.getStatus() != OrderStatus.OPEN || order.getPaymentStatus() != PaymentStatus.UNPAID) {
            throw new BusinessException("Cannot close a closed, cancelled or paid order.");
        }

        try {
            commitStock(order.getLines());
        } catch (Exception e) {
            throw new BusinessException("Inventory commit failed: " + e.getMessage());
        }
        order.setStatus(OrderStatus.CLOSED);
        order.setClosedAt(LocalDateTime.now());
        orderRepository.save(order);
        return mapToOrderResponse(order);
    }

    @Override
    public OrderResponse cancelOrder(UUID orderId) {
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));

        if (order.getStatus() == OrderStatus.CANCELLED || order.getStatus() == OrderStatus.CLOSED) {
            throw new BusinessException("Order is already cancelled or closed.");
        }
        for (OrderLine orderline : order.getLines()){
            if(orderline.getProduct() != null){
                inventoryService.releaseReservation(orderline.getProduct().getId(), orderline.getQuantity());
            }
        }
        order.setStatus(OrderStatus.CANCELLED);
        order.setUpdatedAt(LocalDateTime.now());
        orderRepository.save(order);
        return mapToOrderResponse(order);
    }

    @Override
    public void recordPayment(UUID orderId, UUID paymentId, int amountCents) {
        
        Order order = orderRepository.findById(orderId).
            orElseThrow(() -> new ResourceNotFoundException("Order", orderId));
        // Update payment_status based on total paid vs order total
        
        List<OrderLineResponse> lineResponses = convertOrderLinesToLineResponse(order.getLines());
        List<PricingLineItem> pricingItems = buildPricingLineItems(lineResponses);
        PricingResponse total = pricingService.computeTotals(order.getMerchant().getId(), pricingItems);
        PaymentResponse paymentResponse = paymentService.getPaymentById(paymentId);
        if (paymentResponse == null) {
            throw new ResourceNotFoundException("Payment", paymentId);
        }
        if (paymentResponse.getAmountCents() == total.getTotalCents()){
            order.setPaymentStatus(PaymentStatus.PAID);
        }
        else {
            // TO DO
        }
        orderRepository.save(order);
    }

    private List<OrderLineResponse> convertOrderLinesToLineResponse(List<OrderLine> items){
        List<OrderLineResponse> lineResponses = new ArrayList<>();
        for (OrderLine line : items){
            OrderLineResponse lineResponse = mapToOrderLineResponse(line);
            lineResponses.add(lineResponse);
        }
        return lineResponses;
    }

    private OrderResponse mapToOrderResponse(Order order) {
        List<OrderLineResponse> lineResponses = convertOrderLinesToLineResponse(order.getLines());
        List<PricingLineItem> pricingItems = buildPricingLineItems(lineResponses);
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
        .employeeId(line.getEmployee().getId())
        .itemName(line.toString())
        .quantity(line.getQuantity())
        .unitPriceCents(line.getUnitPriceCents())
        .lineTotalCents(line.getLineTotalCents())
        .build();
    }

    private void validateMerchant(UUID merchantId) {
        MerchantResponse merchantResponse = merchantService.getMerchantById(merchantId);
        if (merchantResponse == null){
            throw new ResourceNotFoundException("Merchant was not found");
        }
    }

    private void validateUser(UUID userId) {
        UserResponse userResponse = userService.getUserById(userId);
        if (userResponse == null){
            throw new ResourceNotFoundException("User was not found");
        }
    }

    private void resolveAndValidateProductsServices(List<OrderLineCreateRequest> items) {
        Set<UUID> itemIds = new HashSet<>();
        for (OrderLineCreateRequest item : items) {
            if (item.getProductId() != null){
                itemIds.add(item.getProductId());
            }
            if (item.getServiceId() != null){
                itemIds.add(item.getServiceId());
            }
        }
        
        List<CatalogItemInfo> catalogItemInfos = catalogService.resolveItems(new ArrayList<>(itemIds));
        // TO DO
    }

    private void checkInventoryEnabled(UUID merchantId) {
        if (!merchantService.isInventoryEnabled(merchantId)) {
            throw new BusinessException("Inventory not enabled for merchant with ID " + merchantId);
        }
    }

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

    private List<PricingLineItem> buildPricingLineItems(List<OrderLineResponse> items)
    {
        List<PricingLineItem> pricingItems = new ArrayList<>();
        for (OrderLineResponse item : items) {
            OrderLineCreateRequest orderLineCreateRequest = OrderLineCreateRequest.builder()
                .productId(item.getProductId())
                .serviceId(item.getServiceId())
                .employeeId(item.getEmployeeId())
                .quantity(item.getQuantity())
                .build();

            PricingLineItem pricingLineItem = buildPricingLineItem(orderLineCreateRequest);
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

    private PricingLineItem buildPricingLineItem(OrderLineCreateRequest item){
        Integer unitPriceInCents = 0;
        
        if (catalogService.getProductById(item.getProductId()) != null){
            ProductResponse productResponse = catalogService.getProductById(item.getProductId());
            unitPriceInCents = productResponse.getBasePrice().multiply(new BigDecimal(100)).intValue();

            return PricingLineItem.builder()
                .itemId(item.getProductId())
                .quantity(item.getQuantity())
                .unitPriceCents(unitPriceInCents)
                .taxRateId(productResponse.getTaxRateId())
                .build();
        }
        else if (catalogService.getServiceById(item.getServiceId()) != null) {
            ServiceResponse serviceResponse = catalogService.getServiceById(item.getServiceId());
            unitPriceInCents = serviceResponse.getBasePriceCents();;

            return PricingLineItem.builder()
                .itemId(item.getServiceId())
                .quantity(item.getQuantity())
                .unitPriceCents(unitPriceInCents)
                .taxRateId(serviceResponse.getTaxRateId())
                .build();
        }
        else {
            throw new ResourceNotFoundException("Product or Service not found for provided ID: " +
                (item.getProductId() != null ? item.getProductId() : item.getServiceId()));
        }
    }

    private OrderLine createOrderLine(Order order, OrderLineCreateRequest item){
        Product product = null;
        com.sales.pos_system.catalog.entity.Service service = null;
        User employee = null;
        TaxRate taxRate = null;
        
        if (catalogService.getProductById(item.getProductId()) != null){
            ProductResponse productResponse = catalogService.getProductById(item.getProductId());
            product = productRepository.findById(item.getProductId()).orElse(null);
            taxRate = taxRateRepository.findById(productResponse.getTaxRateId()).orElse(null);
        }
        else if (catalogService.getServiceById(item.getServiceId()) != null) {
            ServiceResponse serviceResponse = catalogService.getServiceById(item.getServiceId());
            service = serviceRepository.findById(item.getServiceId()).orElse(null);
            taxRate = taxRateRepository.findById(serviceResponse.getTaxRateId()).orElse(null);
            employee = userRepository.findById(item.getEmployeeId()).orElse(null);
        }
        PricingLineItem pricingItem = buildPricingLineItem(item);
        List<PricingLineItem> pricingItemsList = Arrays.asList(pricingItem);
        PricingResponse total = pricingService.computeTotals(order.getMerchant().getId(), pricingItemsList);
        
        OrderLine orderLine = OrderLine.builder()
            .order(order)
            .product(product)
            .service(service)
            .employee(employee)
            .quantity(item.getQuantity())
            .unitPriceCents(pricingItem.getUnitPriceCents())
            .taxRate(taxRate)
            .lineTotalCents(total.getTotalCents())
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
