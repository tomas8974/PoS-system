package com.sales.pos_system.catalog.entity;

import com.sales.pos_system.common.entity.BaseEntity;
import com.sales.pos_system.merchant.entity.Merchant;
import com.sales.pos_system.pricing.entity.TaxRate;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "services")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Service extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "merchant_id", nullable = false)
    private Merchant merchant;

    @Column(nullable = false)
    private String name;

    private String description;

    @Column(name = "duration_minutes")
    private Integer durationMinutes;

    @Column(name = "base_price", nullable = false, precision = 10, scale = 2)
    private BigDecimal basePrice;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tax_rate_id")
    private TaxRate taxRate;

    /**
     * Display flag indicating if this service is a fee (shown differently on receipts).
     * true = fee (e.g., "Service Fee"), false = regular service (e.g., "Haircut")
     */
    @Column(name = "is_fee", nullable = false)
    @Builder.Default
    private Boolean isFee = false;

    /**
     * Self-reference for hierarchical service variants.
     * e.g., "Deep Tissue Massage" has parent "Massage"
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_id")
    private Service parent;

    /**
     * Child services (sub-variants) of this service.
     */
    @OneToMany(mappedBy = "parent", cascade = CascadeType.ALL)
    @Builder.Default
    private List<Service> children = new ArrayList<>();

    /**
     * Returns true if this is a root-level service (no parent).
     */
    public boolean isRootService() {
        return parent == null;
    }

    /**
     * Returns true if this service has sub-variants (children).
     */
    public boolean hasChildren() {
        return children != null && !children.isEmpty();
    }
}
