package com.sales.pos_system.order.mapper;

import com.sales.pos_system.order.dto.OrderLineResponse;
import com.sales.pos_system.order.dto.OrderResponse;
import com.sales.pos_system.order.entity.Order;
import com.sales.pos_system.order.entity.OrderLine;
import com.sales.pos_system.pricing.dto.PricingResponse;
import com.sales.pos_system.pricing.service.PricingService;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class OrderMapper {

    private final PricingService pricingService;

    public OrderResponse toResponse(Order order) {
        if (order == null) {
            return null;
        }
        PricingResponse total = pricingService.computeTotals(order.getMerchant().getId(), order.getLines());
        return OrderResponse.builder()
                .id(order.getId())
                .merchantId(order.getMerchant().getId())
                .createdById(order.getCreatedBy().getId())
                .status(order.getStatus())
                .paymentStatus(order.getPaymentStatus())
                .lines(mapLines(order.getLines()))
                .totalCents(total.getTotalCents())
                .createdAt(order.getCreatedAt())
                .closedAt(order.getClosedAt())
                .discountId(order.getDiscount() != null ? order.getDiscount().getId() : null)
                .taxRateId(order.getTaxRate() != null ? order.getTaxRate().getId() : null)
                .build();
    }

    public List<OrderResponse> toResponseList(List<Order> orders) {
        return orders.stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    private List<OrderLineResponse> mapLines(List<OrderLine> lines) {
        return lines.stream()
                .map(this::mapLine)
                .collect(Collectors.toList());
    }

    private OrderLineResponse mapLine(OrderLine line) {
        String itemName = getItemName(line);
        return OrderLineResponse.builder()
                .id(line.getId())
                .productId(line.getProduct() != null ? line.getProduct().getId() : null)
                .serviceId(line.getService() != null ? line.getService().getId() : null)
                .employeeId(line.getEmployee() != null ? line.getEmployee().getId() : null)
                .taxRateId(line.getTaxRate() != null ? line.getTaxRate().getId() : null)
                .discountId(line.getDiscount() != null ? line.getDiscount().getId() : null)
                .variationId(line.getVariation() != null ? line.getVariation().getId() : null)
                .variationName(line.getVariation() != null ? line.getVariation().getName() : null)
                .variationPriceModifierCents(line.getVariation() != null ? line.getVariation().getPriceModifierCents() : null)
                .itemName(itemName)
                .quantity(line.getQuantity())
                .unitPriceCents(line.getUnitPriceCents())
                .lineTotalCents(line.getLineTotalCents())
                .build();
    }

    private String getItemName(OrderLine line) {
        if (line.getProduct() != null) {
            return line.getProduct().getName();
        } else if (line.getService() != null) {
            return line.getService().getName();
        }
        return "Unknown Item";
    }
}
