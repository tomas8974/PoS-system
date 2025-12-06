package com.sales.pos_system.order.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sales.pos_system.catalog.dto.CatalogItemInfo;
import com.sales.pos_system.catalog.entity.Product;
import com.sales.pos_system.catalog.service.CatalogService;
import com.sales.pos_system.common.enums.CatalogItemType;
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
import com.sales.pos_system.payment.service.PaymentService;
import com.sales.pos_system.pricing.dto.PricingResponse;
import com.sales.pos_system.pricing.service.PricingService;
import com.sales.pos_system.pricing.entity.TaxRate;
import com.sales.pos_system.user.service.UserService;
import com.sales.pos_system.user.entity.User;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class OrderServiceImpl implements OrderService {

    private final OrderRepository orderRepository;
    private final OrderLineRepository orderLineRepository;
    private final CatalogService catalogService;
    private final PricingService pricingService;
    private final PaymentService paymentService;
    private final InventoryService inventoryService;
    private final MerchantService merchantService;
    private final UserService userService;

    @Override
    public Order createOrder(UUID merchantId, UUID userId, OrderCreateRequest request) {
        Merchant merchant = merchantService.getMerchantById(merchantId);
        User user = userService.getUserById(userId);
        for (OrderLineCreateRequest line : request.getItems()) {
            validateOrderLineRequest(line);
        }        
        resolveAndValidateProductsServices(merchantId, request.getItems());
        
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
        return savedOrder;
    }

    @Override
    @Transactional(readOnly = true)
    public Order getOrderById(UUID id) {
        Order order = orderRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Order", id));
        return order;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Order> getOrdersByMerchant(UUID merchantId) {
        return orderRepository.findByMerchantId(merchantId).stream()
            .toList();
    }

    @Override
    public Order addLineToOrder(UUID orderId, OrderLineCreateRequest request) {
        validateOrderLineRequest(request);

        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));

        if (order.getStatus() != OrderStatus.OPEN || order.getPaymentStatus() == PaymentStatus.PAID) {
            throw new BusinessException("Cannot modify a closed, cancelled or paid order.");
        }

        if (request.getProductId() != null && merchantService.isInventoryEnabled(order.getMerchant().getId())){
            inventoryService.reserveStock(request.getProductId(), request.getQuantity());
        }
        OrderLine orderLine = createOrderLine(order, request);
        var savedOrderLine = orderLineRepository.save(orderLine);
        order.addLine(savedOrderLine);
        var savedOrder = orderRepository.save(order);
        return savedOrder;
    }

    @Override
    public Order removeLineFromOrder(UUID orderId, UUID lineId) {
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));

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
        order.removeLine(orderLine);
        orderLineRepository.delete(orderLine);
        var savedOrder = orderRepository.save(order);
        return savedOrder;
    }

    @Override
    public Order updateOrderStatus(UUID orderId, OrderStatusUpdateRequest request) {
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));

        order.setStatus(request.getStatus());
        order.setUpdatedAt(LocalDateTime.now());
        var savedOrder = orderRepository.save(order);
        return savedOrder;
    }

    @Override
    public Order closeOrder(UUID orderId) {
        Order order = orderRepository.findById(orderId).
            orElseThrow(() -> new ResourceNotFoundException("Order", orderId));
        if (order.getStatus() != OrderStatus.OPEN || order.getPaymentStatus() != PaymentStatus.UNPAID) {
            throw new BusinessException("Cannot close a closed, cancelled or paid order.");
        }

        if(merchantService.isInventoryEnabled(order.getMerchant().getId())){
            commitStock(order.getLines());
        }
        order.setStatus(OrderStatus.CLOSED);
        order.setUpdatedAt(LocalDateTime.now());
        order.setClosedAt(order.getUpdatedAt());
        var savedOrder = orderRepository.save(order);
        return savedOrder;
    }

    @Override
    public Order cancelOrder(UUID orderId) {
        Order order = orderRepository.findById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));

        if (order.getStatus() == OrderStatus.CANCELLED || order.getStatus() == OrderStatus.CLOSED) {
            throw new BusinessException("Order is already cancelled or closed.");
        }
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
        return savedOrder;
    }

    private void validateOrderLineRequest(OrderLineCreateRequest item) {

        if (item.getProductId() == null && item.getServiceId() == null) {
            throw new BusinessException("Order line must specify either a productId or serviceId.");
        }
    
        if (item.getProductId() != null && item.getServiceId() != null) {
            throw new BusinessException("Order line cannot have both productId and serviceId.");
        }
    
        if (item.getQuantity() <= 0) {
            throw new BusinessException("Quantity must be greater than zero.");
        }
        if (item.getServiceId() != null && item.getEmployeeId() == null) { 
            throw new BusinessException("Employee ID is required for service items."); 
        }
    }
    @Override
    public void recordPayment(UUID orderId, UUID paymentId, int amountCents) {
        
       // TO DO LATER
       
        /* Order order = orderRepository.findById(orderId).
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
        orderRepository.save(order);*/
    }


    private void resolveAndValidateProductsServices(UUID merchantId, List<OrderLineCreateRequest> items) {
        Set<UUID> itemIds = new HashSet<>();
        for (OrderLineCreateRequest item : items) {
            if (item.getProductId() != null) {
                itemIds.add(item.getProductId());
            } else if (item.getServiceId() != null) {
                itemIds.add(item.getServiceId());
            }
        }

        List<CatalogItemInfo> infos = catalogService.resolveItems(new ArrayList<>(itemIds));

        Map<UUID, CatalogItemInfo> infoMap = infos.stream()
            .collect(Collectors.toMap(CatalogItemInfo::getId, x -> x));

        for (OrderLineCreateRequest item : items) {

            UUID id = item.getProductId() != null ? item.getProductId() : item.getServiceId();
            CatalogItemInfo info = infoMap.get(id);

            if (info == null) {
                throw new ResourceNotFoundException("Catalog item", id);
            }

            if (item.getProductId() != null && info.getType() != CatalogItemType.PRODUCT) {
                throw new BusinessException("Expected a PRODUCT but got a SERVICE for id: " + id);
            }

            if (item.getServiceId() != null && info.getType() != CatalogItemType.SERVICE) {
                throw new BusinessException("Expected a SERVICE but got a PRODUCT for id: " + id);
            }

            if (info.getPrice() == null || info.getPrice().compareTo(BigDecimal.ZERO) <= 0) {
                throw new BusinessException("Catalog item has invalid price: " + info.getName());
            }

            if (info.getTaxRateId() == null) {
                throw new BusinessException("Catalog item has no tax rate: " + info.getName());
            }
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
        BigDecimal unitPriceCents = null;
        
        Product product = item.getProductId() != null 
            ? catalogService.getProductById(item.getProductId())
            : null;

        var service = item.getServiceId() != null
            ? catalogService.getServiceById(item.getServiceId())
            : null;

        if (product != null) {
            taxRate = product.getTaxRate();
            unitPriceCents = product.getBasePrice();
        } 
        else if (service != null) {
            taxRate = service.getTaxRate();
            employee = userService.getUserById(item.getEmployeeId());
            unitPriceCents = service.getBasePrice();
        }
        BigDecimal lineTotal = unitPriceCents.multiply(BigDecimal.valueOf(item.getQuantity())); // TEMPORARY MUST BE CHANGED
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

        //List<OrderLine> orderLines = List.of(orderLine);
        //PricingResponse total = pricingService.computeTotals(order.getMerchant().getId(), orderLines);
        
        //orderLine.setLineTotalCents(total.getTotalCents());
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
