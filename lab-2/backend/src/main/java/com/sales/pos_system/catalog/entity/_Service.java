package com.sales.pos_system.catalog.entity;

import com.sales.pos_system.common.entity.BaseEntity;
import com.sales.pos_system.merchant.entity.Merchant;
import com.sales.pos_system.pricing.entity.TaxRate;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "services")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class _Service extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "merchant_id", nullable = false)
    private Merchant merchant;

    @Column(nullable = false)
    private String name;

    private String description;

    @Column(name = "duration_minutes")
    private Integer durationMinutes;

    @Column(name = "base_price_cents", nullable = false)
    private Integer basePriceCents;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tax_rate_id")
    private TaxRate taxRate;
}
