package com.sales.pos_system.order.entity;

import com.sales.pos_system.pricing.entity.Tax;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Junction entity for taxes applied to an order.
 * Stores a snapshot of the tax at the time of application.
 */
@Entity
@Table(name = "order_taxes")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OrderTax {

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tax_id", nullable = false)
    private Tax tax;

    /**
     * Snapshot of the tax value at time of application.
     * For FLAT: cent amount. For PERCENTAGE: percentage rate.
     */
    @Column(name = "applied_value", nullable = false, precision = 10, scale = 4)
    private BigDecimal appliedValue;

    /**
     * Snapshot of the tax type at time of application.
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "applied_type", nullable = false)
    private Tax.TaxType appliedType;

    /**
     * Calculated tax amount in cents for this order.
     */
    @Column(name = "tax_amount_cents", nullable = false)
    @Builder.Default
    private Integer taxAmountCents = 0;

    @Column(name = "created_at", nullable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    /**
     * Create an OrderTax from a Tax entity, snapshotting its current values.
     */
    public static OrderTax fromTax(Tax tax, Order order) {
        return OrderTax.builder()
                .order(order)
                .tax(tax)
                .appliedValue(tax.getValue())
                .appliedType(tax.getType())
                .taxAmountCents(0)
                .build();
    }
}
