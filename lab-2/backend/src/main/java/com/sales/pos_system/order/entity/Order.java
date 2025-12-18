package com.sales.pos_system.order.entity;

import com.sales.pos_system.common.entity.BaseEntity;
import com.sales.pos_system.common.enums.OrderStatus;
import com.sales.pos_system.common.enums.PaymentStatus;
import com.sales.pos_system.merchant.entity.Merchant;
import com.sales.pos_system.payment.entity.OrderPayment;
import com.sales.pos_system.payment.entity.Refund;
import com.sales.pos_system.pricing.entity.Discount;
import com.sales.pos_system.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "orders")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Order extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "merchant_id", nullable = false)
    private Merchant merchant;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by", nullable = false)
    private User createdBy;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private OrderStatus status = OrderStatus.OPEN;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_status", nullable = false)
    @Builder.Default
    private PaymentStatus paymentStatus = PaymentStatus.UNPAID;

    @Column(name = "closed_at")
    private LocalDateTime closedAt;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private Set<OrderLine> lines = new HashSet<>();

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL)
    @Builder.Default
    private Set<OrderPayment> payments = new HashSet<>();

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL)
    @Builder.Default
    private Set<Refund> refunds = new HashSet<>();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "discount_id")
    private Discount discount;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private Set<OrderTax> taxes = new HashSet<>();

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private Set<OrderFee> fees = new HashSet<>();

    @Column(name = "tip_cents")
    @Builder.Default
    private Integer tipCents = 0;

    @Column(name = "subtotal_cents")
    private Integer subtotalCents;

    @Column(name = "tax_cents")
    private Integer taxCents;

    @Column(name = "discount_cents")
    @Builder.Default
    private Integer discountCents = 0;

    @Column(name = "fee_cents")
    @Builder.Default
    private Integer feeCents = 0;

    @Column(name = "total_cents")
    private Integer totalCents;

    public void addLine(OrderLine line) {
        lines.add(line);
        line.setOrder(this);
    }

    public void removeLine(OrderLine line) {
        lines.remove(line);
        line.setOrder(null);
    }

    public void addTax(OrderTax orderTax) {
        taxes.add(orderTax);
        orderTax.setOrder(this);
    }

    public void removeTax(OrderTax orderTax) {
        taxes.remove(orderTax);
        orderTax.setOrder(null);
    }

    public void addFee(OrderFee orderFee) {
        fees.add(orderFee);
        orderFee.setOrder(this);
    }

    public void removeFee(OrderFee orderFee) {
        fees.remove(orderFee);
        orderFee.setOrder(null);
    }
}
