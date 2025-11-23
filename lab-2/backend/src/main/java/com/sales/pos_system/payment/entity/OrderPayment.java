package com.sales.pos_system.payment.entity;

import com.sales.pos_system.common.entity.BaseEntity;
import com.sales.pos_system.common.enums.PaymentMethod;
import com.sales.pos_system.common.enums.PaymentTransactionStatus;
import com.sales.pos_system.order.entity.Order;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "order_payments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OrderPayment extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_method", nullable = false)
    private PaymentMethod paymentMethod;

    // External reference (e.g., Stripe payment intent ID)
    @Column(name = "gateway_ref_id")
    private String gatewayRefId;

    @Column(name = "amount_cents", nullable = false)
    private Integer amountCents;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private PaymentTransactionStatus status = PaymentTransactionStatus.AUTHORIZED;
}
