package com.sales.pos_system.payment.entity;

import com.sales.pos_system.common.entity.BaseEntity;
import com.sales.pos_system.order.entity.Order;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "refunds")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Refund extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_payment_id", nullable = false)
    private OrderPayment orderPayment;

    @Column(name = "amount_cents", nullable = false)
    private Integer amountCents;

    @Column(columnDefinition = "TEXT")
    private String reason;
}
