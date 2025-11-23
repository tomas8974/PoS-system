package com.sales.pos_system.pricing.controller;

import com.sales.pos_system.pricing.dto.*;
import com.sales.pos_system.pricing.service.PricingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/pricing")
@RequiredArgsConstructor
public class PricingController {

    private final PricingService pricingService;

    @PostMapping("/compute")
    public ResponseEntity<PricingResponse> computeTotals(
            @RequestParam UUID merchantId,
            @Valid @RequestBody List<PricingLineItem> items) {
        return ResponseEntity.ok(pricingService.computeTotals(merchantId, items));
    }

    // Tax Rates
    @PostMapping("/tax-rates")
    public ResponseEntity<TaxRateResponse> createTaxRate(
            @RequestParam UUID merchantId,
            @Valid @RequestBody TaxRateCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(pricingService.createTaxRate(merchantId, request));
    }

    @GetMapping("/tax-rates/{id}")
    public ResponseEntity<TaxRateResponse> getTaxRateById(@PathVariable UUID id) {
        return ResponseEntity.ok(pricingService.getTaxRateById(id));
    }

    @GetMapping("/tax-rates")
    public ResponseEntity<List<TaxRateResponse>> getActiveTaxRates(@RequestParam UUID merchantId) {
        return ResponseEntity.ok(pricingService.getActiveTaxRates(merchantId));
    }

    // Discounts
    @PostMapping("/discounts")
    public ResponseEntity<DiscountResponse> createDiscount(
            @RequestParam UUID merchantId,
            @Valid @RequestBody DiscountCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(pricingService.createDiscount(merchantId, request));
    }

    @GetMapping("/discounts/validate")
    public ResponseEntity<DiscountResponse> validateDiscountCode(@RequestParam String code) {
        return ResponseEntity.ok(pricingService.validateDiscountCode(code));
    }
}
