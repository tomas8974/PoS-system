package com.sales.pos_system.pricing.service;

import com.sales.pos_system.pricing.dto.*;
import com.sales.pos_system.pricing.entity.*;
import com.sales.pos_system.order.entity.OrderLine;

import java.util.List;
import java.util.UUID;

public interface PricingService {

    // Compute totals for order lines
    PricingResponse computeTotals(UUID merchantId, List<OrderLine> items);

    // Tax rate management
    TaxRate createTaxRate(UUID merchantId, TaxRateCreateRequest request);

    TaxRate getTaxRateById(UUID id);

    List<TaxRate> getActiveTaxRates(UUID merchantId);

    // Discount management
    Discount createDiscount(UUID merchantId, DiscountCreateRequest request);

    Discount validateDiscountCode(String code);

    // Apply discount to order total
    int applyDiscount(UUID discountId, int subtotalCents);
}