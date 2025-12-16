package com.sales.pos_system.payment.entity;

import com.sales.pos_system.common.entity.BaseEntity;
import com.sales.pos_system.merchant.entity.Merchant;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "gift_cards")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GiftCard extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "merchant_id", nullable = false)
    private Merchant merchant;

    @Column(nullable = false)
    private String code;

    @Column(name = "original_balance_cents", nullable = false)
    private Integer originalBalanceCents;

    @Column(name = "current_balance_cents", nullable = false)
    private Integer currentBalanceCents;

    @Column(name = "is_active")
    @Builder.Default
    private Boolean isActive = true;

    @Column(name = "expires_at")
    private LocalDateTime expiresAt;

    /**
     * Check if the gift card is valid for use
     */
    public boolean isValid() {
        if (!isActive) return false;
        if (currentBalanceCents <= 0) return false;
        if (expiresAt != null && LocalDateTime.now().isAfter(expiresAt)) return false;
        return true;
    }

    /**
     * Check if the gift card has sufficient balance
     */
    public boolean hasSufficientBalance(Integer amountCents) {
        return currentBalanceCents >= amountCents;
    }

    /**
     * Deduct amount from the gift card balance
     */
    public void deductBalance(Integer amountCents) {
        if (!hasSufficientBalance(amountCents)) {
            throw new IllegalArgumentException("Insufficient gift card balance");
        }
        this.currentBalanceCents -= amountCents;
    }
}
