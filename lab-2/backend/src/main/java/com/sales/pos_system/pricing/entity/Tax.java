package com.sales.pos_system.pricing.entity;

import com.sales.pos_system.common.entity.BaseEntity;
import com.sales.pos_system.merchant.entity.Merchant;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Entity
@Table(name = "taxes")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Tax extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "merchant_id", nullable = false)
    private Merchant merchant;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(name = "type", nullable = false)
    @Builder.Default
    private TaxType type = TaxType.PERCENTAGE;

    @Column(name = "value", nullable = false, precision = 10, scale = 4)
    private BigDecimal value;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    public enum TaxType {
        FLAT,       // Fixed cent amount (e.g., 250 for $2.50)
        PERCENTAGE  // Percentage of subtotal (e.g., 8.5 for 8.5%)
    }

    /**
     * Calculate tax amount in cents for a given subtotal.
     * For FLAT: returns the value directly (already in cents)
     * For PERCENTAGE: calculates percentage of subtotal
     *
     * @param subtotalCents the subtotal in cents (used for PERCENTAGE calculations)
     * @return tax amount in cents
     */
    public int calculateTaxCents(int subtotalCents) {
        if (value == null || value.compareTo(BigDecimal.ZERO) <= 0) {
            return 0;
        }

        if (type == TaxType.FLAT) {
            // FLAT: value is already in cents
            return value.setScale(0, RoundingMode.HALF_UP).intValue();
        } else {
            // PERCENTAGE: value is the percentage (e.g., 8.5 means 8.5%)
            BigDecimal rate = value.divide(BigDecimal.valueOf(100), 6, RoundingMode.HALF_UP);
            return BigDecimal.valueOf(subtotalCents)
                    .multiply(rate)
                    .setScale(0, RoundingMode.HALF_UP)
                    .intValue();
        }
    }

    /**
     * Get a display-friendly representation of the tax value.
     * For FLAT: returns dollar amount (e.g., "$2.50")
     * For PERCENTAGE: returns percentage (e.g., "8.5%")
     */
    public String getDisplayValue() {
        if (value == null) {
            return "N/A";
        }
        if (type == TaxType.FLAT) {
            // Convert cents to dollars for display
            BigDecimal dollars = value.divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            return "$" + dollars.toPlainString();
        } else {
            return value.stripTrailingZeros().toPlainString() + "%";
        }
    }
}
