package com.sales.pos_system.order.entity;

import com.sales.pos_system.catalog.entity.Product;
import com.sales.pos_system.catalog.entity.ProductVariation;
import com.sales.pos_system.catalog.entity.Service;
import com.sales.pos_system.common.entity.BaseEntity;
import com.sales.pos_system.pricing.entity.Discount;
import com.sales.pos_system.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.util.HashSet;
import java.util.Set;


@Entity
@Table(name = "order_lines")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OrderLine extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id")
    private Product product;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "service_id")
    private Service service;

    /**
     * ProductVariation selected for this line (e.g., Size: Large, Milk: Oat).
     * Only applicable when product is set.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "variation_id")
    private ProductVariation variation;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "employee_id")
    private User employee;

    @Column(nullable = false)
    private Integer quantity;

    // Snapshot of price at time of sale (immutable for historical accuracy)
    @Column(name = "unit_price_cents", nullable = false)
    private Integer unitPriceCents;

    // Taxes applied to this order line
    @OneToMany(mappedBy = "orderLine", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private Set<OrderLineTax> taxes = new HashSet<>();

    // Discount applied to this line
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "discounts_id")
    private Discount discount;

    @Column(name = "line_total_cents", nullable = false)
    private Integer lineTotalCents;

    public void addTax(OrderLineTax tax) {
        taxes.add(tax);
        tax.setOrderLine(this);
    }

    public void removeTax(OrderLineTax tax) {
        taxes.remove(tax);
        tax.setOrderLine(null);
    }
}
