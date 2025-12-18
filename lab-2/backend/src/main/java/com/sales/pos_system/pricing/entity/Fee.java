package com.sales.pos_system.pricing.entity;

import com.sales.pos_system.common.entity.BaseEntity;
import com.sales.pos_system.merchant.entity.Merchant;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Entity
@Table(name = "fees")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Fee extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "merchant_id", nullable = false)
    private Merchant merchant;

    @Column(nullable = false)
    private String name;

    /**
     * Fee amount in cents (e.g., 500 = EUR 5.00).
     * FLAT type only - no percentages.
     */
    @Column(name = "value", nullable = false)
    private Integer value;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    /**
     * Get display-friendly representation of the fee value.
     * Returns euro amount (e.g., "5.00")
     */
    public String getDisplayValue() {
        if (value == null) {
            return "N/A";
        }
        BigDecimal amount = BigDecimal.valueOf(value)
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        return amount.toPlainString();
    }
}
