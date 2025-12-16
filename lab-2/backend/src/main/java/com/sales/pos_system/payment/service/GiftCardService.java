package com.sales.pos_system.payment.service;

import com.sales.pos_system.payment.dto.GiftCardCreateRequest;
import com.sales.pos_system.payment.dto.GiftCardResponse;
import com.sales.pos_system.payment.entity.GiftCard;

import java.util.List;
import java.util.UUID;

public interface GiftCardService {

    /**
     * Create a new gift card
     */
    GiftCard createGiftCard(GiftCardCreateRequest request);

    /**
     * Find a gift card by code within a merchant
     */
    GiftCard findByCode(String code, UUID merchantId);

    /**
     * Validate and deduct amount from a gift card
     * @return the updated gift card
     * @throws BusinessException if card is invalid or has insufficient balance
     */
    GiftCard validateAndDeduct(String code, UUID merchantId, Integer amountCents);

    /**
     * Get the current balance of a gift card
     */
    Integer getBalance(String code, UUID merchantId);

    /**
     * Get all gift cards for a merchant
     */
    List<GiftCard> getGiftCardsByMerchant(UUID merchantId);

    /**
     * Deactivate a gift card
     */
    void deactivateGiftCard(UUID giftCardId);
}
