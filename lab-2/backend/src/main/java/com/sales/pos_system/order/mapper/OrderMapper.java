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
        PricingResponse computed = pricingService.computeTotals(order.getMerchant().getId(), order.getLines());

        // Use persisted totals if available (closed orders), otherwise use computed values
        Integer subtotalCents = order.getSubtotalCents() != null
                ? order.getSubtotalCents()
                : computed.getSubtotalCents().intValue();
        Integer taxCents = order.getTaxCents() != null
                ? order.getTaxCents()
                : computed.getTaxCents().intValue();
        Integer tipCents = order.getTipCents() != null ? order.getTipCents() : 0;
        Integer discountCents = order.getDiscountCents() != null ? order.getDiscountCents() : 0;

        // Use persisted total or compute: subtotal + tax + tip - discount
        java.math.BigDecimal totalCents = order.getTotalCents() != null
                ? java.math.BigDecimal.valueOf(order.getTotalCents())
                : java.math.BigDecimal.valueOf(subtotalCents + taxCents + tipCents - discountCents);

        return OrderResponse.builder()
                .id(order.getId())
                .merchantId(order.getMerchant().getId())
                .createdById(order.getCreatedBy().getId())
                .status(order.getStatus())
                .paymentStatus(order.getPaymentStatus())
                .lines(mapLines(order.getLines()))
                .totalCents(totalCents)
                .createdAt(order.getCreatedAt())
                .closedAt(order.getClosedAt())
                .discountId(order.getDiscount() != null ? order.getDiscount().getId() : null)
                .taxRateId(order.getTaxRate() != null ? order.getTaxRate().getId() : null)
                .tipCents(tipCents)
                .subtotalCents(subtotalCents)
                .taxCents(taxCents)
                .discountCents(discountCents)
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
        Boolean isFee = line.getService() != null ? line.getService().getIsFee() : null;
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
                .isFee(isFee)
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
