package com.sales.pos_system.pricing.service;

import com.sales.pos_system.pricing.dto.*;
import com.sales.pos_system.pricing.repository.DiscountRepository;
import com.sales.pos_system.pricing.repository.TaxRateRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class PricingServiceImpl implements PricingService {

    private final TaxRateRepository taxRateRepository;
    private final DiscountRepository discountRepository;

    @Override
    @Transactional(readOnly = true)
    public PricingResponse computeTotals(UUID merchantId, List<PricingLineItem> items) {
        // TODO: Implement pricing calculation
        // 1. Calculate subtotal from line items
        // 2. Apply versioned tax rates to each line
        // 3. Calculate service charge if applicable
        // 4. Return detailed breakdown
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public TaxRateResponse createTaxRate(UUID merchantId, TaxRateCreateRequest request) {
        // TODO: Implement - creates new versioned tax rate
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    @Transactional(readOnly = true)
    public TaxRateResponse getTaxRateById(UUID id) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    @Transactional(readOnly = true)
    public List<TaxRateResponse> getActiveTaxRates(UUID merchantId) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public DiscountResponse createDiscount(UUID merchantId, DiscountCreateRequest request) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    @Transactional(readOnly = true)
    public DiscountResponse validateDiscountCode(String code) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    @Transactional(readOnly = true)
    public int applyDiscount(UUID discountId, int subtotalCents) {
        // TODO: Implement discount application
        throw new UnsupportedOperationException("Not yet implemented");
    }
}
