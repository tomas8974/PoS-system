package com.sales.pos_system.pricing.controller;

import com.sales.pos_system.order.entity.OrderLine;
import com.sales.pos_system.pricing.dto.*;
import com.sales.pos_system.pricing.entity.*;
import com.sales.pos_system.pricing.service.PricingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/pricing")
@RequiredArgsConstructor
public class PricingController {

    private final PricingService pricingService;

    @PostMapping("/compute")
    public ResponseEntity<PricingResponse> computeTotals(
            @RequestParam UUID merchantId,
            @Valid @RequestBody List<OrderLine> items) {
        log.info("POST /api/pricing/compute - Computing totals for merchant: {} with {} items",
                merchantId, items != null ? items.size() : 0);
        PricingResponse response = pricingService.computeTotals(merchantId, items);
        log.debug("Computed totals response: {}", response);
        return ResponseEntity.ok(response);
    }

    // Tax Rates
    @PostMapping("/tax-rates")
    public ResponseEntity<TaxRateResponse> createTaxRate(
            @RequestParam UUID merchantId,
            @Valid @RequestBody TaxRateCreateRequest request) {
        log.info("POST /api/pricing/tax-rates - Creating tax rate for merchant: {}, name: {}",
                merchantId, request.getName());
        TaxRateResponse response = mapToTaxRateResponse(pricingService.createTaxRate(merchantId, request));
        log.info("Tax rate created successfully with ID: {}", response.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/tax-rates/{id}")
    public ResponseEntity<TaxRateResponse> getTaxRateById(@PathVariable UUID id) {
        log.info("GET /api/pricing/tax-rates/{} - Fetching tax rate", id);
        TaxRateResponse response = mapToTaxRateResponse(pricingService.getTaxRateById(id));
        log.debug("Retrieved tax rate: {}", response.getName());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/tax-rates")
    public ResponseEntity<List<TaxRateResponse>> getActiveTaxRates(@RequestParam UUID merchantId) {
        log.info("GET /api/pricing/tax-rates - Fetching active tax rates for merchant: {}", merchantId);
        List<TaxRate> taxRates = pricingService.getActiveTaxRates(merchantId);
        log.info("Found {} active tax rates", taxRates.size());
        List<TaxRateResponse> taxRateResponses = taxRates.stream()
                .map(this::mapToTaxRateResponse)
                .toList();
        return ResponseEntity.ok(taxRateResponses);
    }

    @GetMapping("/tax-rates/all")
    public ResponseEntity<List<TaxRateResponse>> getAllTaxRatesDebug() {
        log.info("GET /api/pricing/tax-rates/all - DEBUG endpoint");
        List<TaxRate> taxRates = pricingService.getAllTaxRates();
        log.info("Found {} total tax rates in database", taxRates.size());
        List<TaxRateResponse> responses = taxRates.stream()
                .map(this::mapToTaxRateResponse)
                .toList();
        return ResponseEntity.ok(responses);
    }

    @GetMapping("/tax-rates/paged")
    public ResponseEntity<Page<TaxRateResponse>> findAllActiveTaxRates(
            @RequestParam UUID merchantId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "effectiveFrom") String sortBy,
            @RequestParam(defaultValue = "false") boolean ascending
    ) {
        Sort sort = ascending ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);
        Page<TaxRate> taxRates = pricingService.findAllActiveTaxRates(merchantId, pageable);
        Page<TaxRateResponse> responses = taxRates.map(this::mapToTaxRateResponse);
        return ResponseEntity.ok(responses);
    }

    // Discounts
    @GetMapping("/discounts")
    public ResponseEntity<List<DiscountResponse>> getActiveDiscounts(@RequestParam UUID merchantId) {
        log.info("GET /api/pricing/discounts - Fetching active discounts for merchant: {}", merchantId);
        List<Discount> discounts = pricingService.getActiveDiscounts(merchantId);
        log.info("Service returned {} discounts", discounts.size());
        for (Discount d : discounts) {
            log.info("Discount: id={}, name={}, isActive={}", d.getId(), d.getName(), d.getIsActive());
        }
        List<DiscountResponse> responses = discounts.stream()
                .map(this::mapToDiscountResponse)
                .toList();
        log.info("Mapped to {} responses", responses.size());
        return ResponseEntity.ok(responses);
    }

    @GetMapping("/discounts/all")
    public ResponseEntity<List<DiscountResponse>> getAllDiscountsDebug() {
        log.info("GET /api/pricing/discounts/all - DEBUG endpoint");
        List<Discount> discounts = pricingService.getActiveDiscounts(null);
        log.info("Found {} total discounts in database", discounts.size());
        List<DiscountResponse> responses = discounts.stream()
                .map(this::mapToDiscountResponse)
                .toList();
        return ResponseEntity.ok(responses);
    }

    @PostMapping("/discounts")
    public ResponseEntity<DiscountResponse> createDiscount(
            @RequestParam UUID merchantId,
            @Valid @RequestBody DiscountCreateRequest request) {
        log.info("POST /api/pricing/discounts - Creating discount for merchant: {}, code: {}",
                merchantId, request.getCode());
        DiscountResponse response = mapToDiscountResponse(pricingService.createDiscount(merchantId, request));
        log.info("Discount created successfully with ID: {}", response.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/discounts/validate")
    public ResponseEntity<DiscountResponse> validateDiscountCode(@RequestParam String code) {
        log.info("GET /api/pricing/discounts/validate - Validating discount code: {}", code);
        DiscountResponse response = mapToDiscountResponse(pricingService.validateDiscountCode(code));
        log.info("Discount code validated successfully: {}", code);
        return ResponseEntity.ok(response);
    }

    private TaxRateResponse mapToTaxRateResponse(TaxRate tax) {
        return TaxRateResponse.builder()
                .id(tax.getId())
                .name(tax.getName())
                .ratePercent(tax.getRatePercent())
                .effectiveFrom(tax.getEffectiveFrom())
                .effectiveTo(tax.getEffectiveTo())
                .isActive(tax.isActive())
                .build();
    }

    private DiscountResponse mapToDiscountResponse(Discount discount) {
        return DiscountResponse.builder()
                .id(discount.getId())
                .name(discount.getName())
                .code(discount.getCode())
                .discountType(discount.getDiscountType())
                .value(discount.getValue())
                .isActive(discount.getIsActive())
                .build();
    }
}
