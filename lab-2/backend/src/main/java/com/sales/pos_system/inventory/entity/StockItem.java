package com.sales.pos_system.inventory.entity;

import com.sales.pos_system.catalog.entity.Product;
import com.sales.pos_system.common.entity.BaseEntity;
import com.sales.pos_system.merchant.entity.Merchant;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "stock_items")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StockItem extends BaseEntity {

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false, unique = true)
    private Product product;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "merchant_id", nullable = false)
    private Merchant merchant;

    @Column(name = "quantity_on_hand", nullable = false)
    @Builder.Default
    private Integer quantityOnHand = 0;

    @Column(name = "reserved_quantity", nullable = false)
    @Builder.Default
    private Integer reservedQuantity = 0;

    public Integer getAvailableQuantity() {
        return quantityOnHand - reservedQuantity;
    }

    public boolean hasAvailableStock(int quantity) {
        return getAvailableQuantity() >= quantity;
    }

    public void reserveStock(int quantity) {
        if (!hasAvailableStock(quantity)) {
            throw new IllegalStateException("Insufficient stock available");
        }
        this.reservedQuantity += quantity;
    }

    public void commitReservation(int quantity) {
        this.reservedQuantity -= quantity;
        this.quantityOnHand -= quantity;
    }

    public void releaseReservation(int quantity) {
        this.reservedQuantity -= quantity;
    }
}
