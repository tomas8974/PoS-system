package com.sales.pos_system.pricing.service;

import com.sales.pos_system.pricing.dto.*;

import java.util.List;
import java.util.UUID;

public interface PricingService {

    // Compute totals for order lines
    PricingResponse computeTotals(UUID merchantId, List<PricingLineItem> items);

    // Tax rate management
    TaxRateResponse createTaxRate(UUID merchantId, TaxRateCreateRequest request);

    TaxRateResponse getTaxRateById(UUID id);

    List<TaxRateResponse> getActiveTaxRates(UUID merchantId);

    // Discount management
    DiscountResponse createDiscount(UUID merchantId, DiscountCreateRequest request);

    DiscountResponse validateDiscountCode(String code);

    // Apply discount to order total
    int applyDiscount(UUID discountId, int subtotalCents);
}
