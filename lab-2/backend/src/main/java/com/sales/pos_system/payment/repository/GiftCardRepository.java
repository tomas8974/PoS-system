package com.sales.pos_system.payment.repository;

import com.sales.pos_system.payment.entity.GiftCard;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface GiftCardRepository extends JpaRepository<GiftCard, UUID> {

    /**
     * Find a gift card by code within a specific merchant
     */
    Optional<GiftCard> findByCodeAndMerchantId(String code, UUID merchantId);

    /**
     * Find a gift card by code (across all merchants)
     */
    Optional<GiftCard> findByCode(String code);

    /**
     * Get all gift cards for a merchant
     */
    List<GiftCard> findByMerchantId(UUID merchantId);

    /**
     * Get all active gift cards for a merchant
     */
    List<GiftCard> findByMerchantIdAndIsActiveTrue(UUID merchantId);

    /**
     * Check if a code already exists for a merchant
     */
    boolean existsByCodeAndMerchantId(String code, UUID merchantId);
}
