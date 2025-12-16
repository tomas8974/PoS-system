package com.sales.pos_system.pricing.entity;

import com.sales.pos_system.catalog.entity.Product;
import com.sales.pos_system.catalog.entity.Service;
import com.sales.pos_system.common.entity.BaseEntity;
import com.sales.pos_system.merchant.entity.Merchant;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;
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

    @Column(name = "discount_value", precision = 10, scale = 2)
    private BigDecimal value;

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

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
        name = "discount_products",
        joinColumns = @JoinColumn(name = "discount_id"),
        inverseJoinColumns = @JoinColumn(name = "product_id")
    )
    @Builder.Default
    private Set<Product> eligibleProducts = new HashSet<>();

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
        name = "discount_services",
        joinColumns = @JoinColumn(name = "discount_id"),
        inverseJoinColumns = @JoinColumn(name = "service_id")
    )
    @Builder.Default
    private Set<Service> eligibleServices = new HashSet<>();

    public enum DiscountType {
        PERCENTAGE,
        FIXED_AMOUNT
    }

    /**
     * Returns true if this discount applies to all products (no specific product restrictions).
     */
    public boolean appliesToAllProducts() {
        return eligibleProducts == null || eligibleProducts.isEmpty();
    }

    /**
     * Returns true if this discount applies to all services (no specific service restrictions).
     */
    public boolean appliesToAllServices() {
        return eligibleServices == null || eligibleServices.isEmpty();
    }

    /**
     * Returns true if this discount applies to all items (no product OR service restrictions).
     */
    public boolean appliesToAllItems() {
        return appliesToAllProducts() && appliesToAllServices();
    }

    /**
     * Returns true if this discount applies to the specified product.
     */
    public boolean appliesToProduct(UUID productId) {
        if (appliesToAllItems()) {
            return true;
        }
        if (eligibleProducts != null && !eligibleProducts.isEmpty()) {
            return eligibleProducts.stream().anyMatch(p -> p.getId().equals(productId));
        }
        return false;
    }

    /**
     * Returns true if this discount applies to the specified service.
     */
    public boolean appliesToService(UUID serviceId) {
        if (appliesToAllItems()) {
            return true;
        }
        if (eligibleServices != null && !eligibleServices.isEmpty()) {
            return eligibleServices.stream().anyMatch(s -> s.getId().equals(serviceId));
        }
        return false;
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
        if (value == null || value.compareTo(BigDecimal.ZERO) <= 0) {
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
     * Deducts the specified amount from this discount's value.
     * Only valid for non-reusable (gift card) discounts.
     *
     * @param amount the amount to deduct
     * @throws IllegalStateException if this is a reusable discount
     * @throws IllegalArgumentException if the amount exceeds the current value
     */
    public void deductValue(BigDecimal amount) {
        if (Boolean.TRUE.equals(reusable)) {
            throw new IllegalStateException("Cannot deduct from reusable discounts");
        }
        if (value == null || value.compareTo(amount) < 0) {
            throw new IllegalArgumentException("Insufficient balance");
        }
        this.value = this.value.subtract(amount);
    }

    /**
     * Returns true if this discount has sufficient balance for the specified amount.
     * For reusable discounts, always returns true if the discount is valid.
     */
    public boolean hasSufficientBalance(BigDecimal amount) {
        if (Boolean.TRUE.equals(reusable)) {
            return isValid();
        }
        return value != null && value.compareTo(amount) >= 0;
    }
}
