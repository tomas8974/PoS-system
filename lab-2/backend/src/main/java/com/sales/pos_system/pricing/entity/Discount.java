package com.sales.pos_system.pricing.entity;

import com.sales.pos_system.catalog.entity.Product;
import com.sales.pos_system.common.entity.BaseEntity;
import com.sales.pos_system.merchant.entity.Merchant;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "discounts")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Discount extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "merchant_id", nullable = false)
    private Merchant merchant;

    @Column(nullable = false)
    private String name;

    private String code;

    @Enumerated(EnumType.STRING)
    @Column(name = "discount_type", nullable = false)
    private DiscountType discountType;

    /**
     * For PERCENTAGE: whole number (e.g., 10 = 10% off)
     * For FIXED_AMOUNT: cents (e.g., 500 = €5.00 off)
     */
    @Column(name = "discount_value", nullable = false)
    private Integer value;

    @Column(name = "reusable")
    @Builder.Default
    private Boolean reusable = true;

    @Column(name = "effective_from")
    private LocalDateTime effectiveFrom;

    @Column(name = "effective_to")
    private LocalDateTime effectiveTo;

    @Column(name = "is_active")
    @Builder.Default
    private Boolean isActive = true;

    /**
     * NULL = basket-wide discount (applies to whole order)
     * Specific ID = item-specific discount (applies only to that product)
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id")
    private Product product;

    public enum DiscountType {
        PERCENTAGE,
        FIXED_AMOUNT
    }

    /**
     * Returns true if this is a basket-wide discount (no specific product).
     */
    public boolean isBasketWide() {
        return product == null;
    }

    /**
     * Returns true if this discount applies to a specific product.
     */
    public boolean isItemSpecific() {
        return product != null;
    }

    /**
     * Returns the product ID this discount applies to, or null if basket-wide.
     */
    public UUID getProductId() {
        return product != null ? product.getId() : null;
    }

    /**
     * Returns true if this is a gift card (non-reusable FIXED_AMOUNT discount).
     */
    public boolean isGiftCard() {
        return discountType == DiscountType.FIXED_AMOUNT && !Boolean.TRUE.equals(reusable);
    }

    /**
     * Returns true if this discount is currently valid (active, within date range, has value).
     */
    public boolean isValid() {
        if (!Boolean.TRUE.equals(isActive)) {
            return false;
        }
        if (value == null || value <= 0) {
            return false;
        }
        LocalDateTime now = LocalDateTime.now();
        if (effectiveFrom != null && now.isBefore(effectiveFrom)) {
            return false;
        }
        if (effectiveTo != null && now.isAfter(effectiveTo)) {
            return false;
        }
        return true;
    }

    /**
     * Deducts the specified amount (in cents) from this discount's value.
     * Only valid for non-reusable (gift card) discounts.
     */
    public void deductValue(int amountCents) {
        if (Boolean.TRUE.equals(reusable)) {
            throw new IllegalStateException("Cannot deduct from reusable discounts");
        }
        if (value == null || value < amountCents) {
            throw new IllegalArgumentException("Insufficient balance");
        }
        this.value = this.value - amountCents;
    }

    /**
     * Returns true if this discount has sufficient balance for the specified amount.
     */
    public boolean hasSufficientBalance(int amountCents) {
        if (Boolean.TRUE.equals(reusable)) {
            return isValid();
        }
        return value != null && value >= amountCents;
    }

    /**
     * Get value in euros (for display purposes).
     */
    public double getValueInEuros() {
        if (value == null) return 0;
        if (discountType == DiscountType.PERCENTAGE) {
            return value; // Already a whole number percentage
        }
        return value / 100.0; // Convert cents to euros
    }
}
