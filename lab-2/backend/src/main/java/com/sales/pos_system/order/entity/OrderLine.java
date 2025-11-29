package com.sales.pos_system.order.entity;

import com.sales.pos_system.catalog.entity.Product;
import com.sales.pos_system.catalog.entity._Service;
import com.sales.pos_system.common.entity.BaseEntity;
import com.sales.pos_system.pricing.entity.TaxRate;
import com.sales.pos_system.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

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
    private _Service service;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "employee_id")
    private User employee;

    @Column(nullable = false)
    private Integer quantity;

    // Snapshot of price at time of sale (immutable for historical accuracy)
    @Column(name = "unit_price_cents", nullable = false)
    private Integer unitPriceCents;

    // Immutable reference to tax rate version used
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tax_rate_id")
    private TaxRate taxRate;

    @Column(name = "line_total_cents", nullable = false)
    private Integer lineTotalCents;
}
