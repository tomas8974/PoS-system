package com.sales.pos_system.pricing.service;

import com.sales.pos_system.pricing.dto.*;
import com.sales.pos_system.pricing.entity.*;
import com.sales.pos_system.order.entity.OrderLine;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Page;

public interface PricingService {

    // Compute totals for order lines
    PricingResponse computeTotals(UUID merchantId, List<OrderLine> items);

    // Tax rate management
    TaxRate createTaxRate(UUID merchantId, TaxRateCreateRequest request);

    TaxRate getTaxRateById(UUID id);

    List<TaxRate> getActiveTaxRates(UUID merchantId);

    List<TaxRate> getAllTaxRates();

    Page<TaxRate> findAllActiveTaxRates(UUID merchantId, Pageable pageable);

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
}
