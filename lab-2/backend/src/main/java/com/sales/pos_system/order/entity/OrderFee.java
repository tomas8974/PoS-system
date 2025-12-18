package com.sales.pos_system.order.entity;

import com.sales.pos_system.pricing.entity.Fee;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Junction entity for fees applied to an order.
 * Stores a snapshot of the fee at the time of application.
 */
@Entity
@Table(name = "order_fees")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OrderFee {

    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fee_id", nullable = false)
    private Fee fee;

    /**
     * Snapshot of the fee value in cents at time of application.
     */
    @Column(name = "applied_value", nullable = false)
    private Integer appliedValue;

    /**
     * Fee amount in cents applied to this order.
     * For FLAT fees, this equals appliedValue.
     */
    @Column(name = "fee_amount_cents", nullable = false)
    @Builder.Default
    private Integer feeAmountCents = 0;

    @Column(name = "created_at", nullable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    /**
     * Create an OrderFee from a Fee entity, snapshotting its current value.
     */
    public static OrderFee fromFee(Fee fee, Order order) {
        return OrderFee.builder()
                .order(order)
                .fee(fee)
                .appliedValue(fee.getValue())
                .feeAmountCents(fee.getValue())
                .build();
    }
}
