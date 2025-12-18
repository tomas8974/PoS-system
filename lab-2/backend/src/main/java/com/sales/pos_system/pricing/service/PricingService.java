package com.sales.pos_system.pricing.service;

import com.sales.pos_system.pricing.dto.*;
import com.sales.pos_system.pricing.entity.*;
import com.sales.pos_system.order.entity.OrderLine;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Page;

public interface PricingService {

    // Compute totals for order lines
    PricingResponse computeTotals(UUID merchantId, Collection<OrderLine> items);

    // Tax management
    Tax createTax(UUID merchantId, TaxCreateRequest request);

    Tax updateTax(UUID taxId, TaxUpdateRequest request);

    Tax getTaxById(UUID id);

    List<Tax> getActiveTaxes(UUID merchantId);

    List<Tax> getAllTaxes(UUID merchantId);

    Page<Tax> getActiveTaxesPaged(UUID merchantId, Pageable pageable);

    void deactivateTax(UUID taxId);

    /**
     * Calculate total tax amount for a list of taxes.
     * Order: FLAT taxes first, then PERCENTAGE taxes applied to (subtotal + flat taxes).
     */
    int calculateTaxes(int subtotalCents, List<Tax> taxes);

    // Discount management
    Discount createDiscount(UUID merchantId, DiscountCreateRequest request);

    Discount getDiscountById(UUID id);

    Discount validateDiscountCode(String code);

    Discount getDiscountByCode(String code, UUID merchantId);

    List<Discount> getActiveDiscounts(UUID merchantId);

    // Apply discount to order total
    int applyDiscount(UUID discountId, int subtotalCents);

    // Gift card operations (non-reusable FIXED_AMOUNT discounts)
    List<Discount> getGiftCards(UUID merchantId);

    BigDecimal getGiftCardBalance(String code, UUID merchantId);

    Discount getGiftCardByCode(String code, UUID merchantId);

    Discount deductFromDiscount(UUID discountId, BigDecimal amount);

    void deactivateDiscount(UUID discountId);

    // Fee management
    Fee createFee(UUID merchantId, FeeCreateRequest request);

    Fee updateFee(UUID feeId, FeeUpdateRequest request);

    Fee getFeeById(UUID id);

    List<Fee> getActiveFees(UUID merchantId);

    List<Fee> getAllFees(UUID merchantId);

    Page<Fee> getActiveFeesPaged(UUID merchantId, Pageable pageable);

    void deactivateFee(UUID feeId);
}
