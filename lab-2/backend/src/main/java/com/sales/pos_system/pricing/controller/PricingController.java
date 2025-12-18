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
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import org.hibernate.Hibernate;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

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

    // Taxes
    @PostMapping("/taxes")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<TaxResponse> createTax(
            @RequestParam UUID merchantId,
            @Valid @RequestBody TaxCreateRequest request) {
        log.info("POST /api/pricing/taxes - Creating tax for merchant: {}, name: {}, type: {}",
                merchantId, request.getName(), request.getType());
        TaxResponse response = mapToTaxResponse(pricingService.createTax(merchantId, request));
        log.info("Tax created successfully with ID: {}", response.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/taxes/{id}")
    public ResponseEntity<TaxResponse> getTaxById(@PathVariable UUID id) {
        log.info("GET /api/pricing/taxes/{} - Fetching tax", id);
        TaxResponse response = mapToTaxResponse(pricingService.getTaxById(id));
        log.debug("Retrieved tax: {}", response.getName());
        return ResponseEntity.ok(response);
    }

    @PutMapping("/taxes/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<TaxResponse> updateTax(
            @PathVariable UUID id,
            @Valid @RequestBody TaxUpdateRequest request) {
        log.info("PUT /api/pricing/taxes/{} - Updating tax", id);
        TaxResponse response = mapToTaxResponse(pricingService.updateTax(id, request));
        log.info("Tax updated successfully: {}", id);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/taxes")
    public ResponseEntity<List<TaxResponse>> getActiveTaxes(@RequestParam UUID merchantId) {
        log.info("GET /api/pricing/taxes - Fetching active taxes for merchant: {}", merchantId);
        List<Tax> taxes = pricingService.getActiveTaxes(merchantId);
        log.info("Found {} active taxes", taxes.size());
        List<TaxResponse> taxResponses = taxes.stream()
                .map(this::mapToTaxResponse)
                .toList();
        return ResponseEntity.ok(taxResponses);
    }

    @GetMapping("/taxes/all")
    public ResponseEntity<List<TaxResponse>> getAllTaxes(@RequestParam UUID merchantId) {
        log.info("GET /api/pricing/taxes/all - Fetching all taxes for merchant: {}", merchantId);
        List<Tax> taxes = pricingService.getAllTaxes(merchantId);
        log.info("Found {} total taxes for merchant", taxes.size());
        List<TaxResponse> responses = taxes.stream()
                .map(this::mapToTaxResponse)
                .toList();
        return ResponseEntity.ok(responses);
    }

    @GetMapping("/taxes/paged")
    public ResponseEntity<Page<TaxResponse>> getActiveTaxesPaged(
            @RequestParam UUID merchantId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "name") String sortBy,
            @RequestParam(defaultValue = "true") boolean ascending
    ) {
        Sort sort = ascending ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);
        Page<Tax> taxes = pricingService.getActiveTaxesPaged(merchantId, pageable);
        Page<TaxResponse> responses = taxes.map(this::mapToTaxResponse);
        return ResponseEntity.ok(responses);
    }

    @DeleteMapping("/taxes/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<Void> deactivateTax(@PathVariable UUID id) {
        log.info("DELETE /api/pricing/taxes/{} - Deactivating tax", id);
        pricingService.deactivateTax(id);
        log.info("Tax deactivated successfully: {}", id);
        return ResponseEntity.noContent().build();
    }

    // Discounts
    @GetMapping("/discounts")
    public ResponseEntity<List<DiscountResponse>> getActiveDiscounts(@RequestParam UUID merchantId) {
        log.info("GET /api/pricing/discounts - Fetching active discounts for merchant: {}", merchantId);
        List<Discount> discounts = pricingService.getActiveDiscounts(merchantId);
        log.info("Service returned {} discounts", discounts.size());
        List<DiscountResponse> responses = discounts.stream()
                .map(this::mapToDiscountResponse)
                .toList();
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
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<DiscountResponse> createDiscount(
            @RequestParam UUID merchantId,
            @Valid @RequestBody DiscountCreateRequest request) {
        log.info("POST /api/pricing/discounts - Creating discount for merchant: {}, code: {}, reusable: {}",
                merchantId, request.getCode(), request.getReusable());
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

    @DeleteMapping("/discounts/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<Void> deactivateDiscount(@PathVariable UUID id) {
        log.info("DELETE /api/pricing/discounts/{} - Deactivating discount", id);
        pricingService.deactivateDiscount(id);
        log.info("Discount deactivated successfully: {}", id);
        return ResponseEntity.noContent().build();
    }

    // Gift Cards (non-reusable FIXED_AMOUNT discounts)
    @GetMapping("/gift-cards")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<List<DiscountResponse>> getGiftCards(@RequestParam UUID merchantId) {
        log.info("GET /api/pricing/gift-cards - Fetching gift cards for merchant: {}", merchantId);
        List<Discount> giftCards = pricingService.getGiftCards(merchantId);
        log.info("Found {} gift cards", giftCards.size());
        List<DiscountResponse> responses = giftCards.stream()
                .map(this::mapToDiscountResponse)
                .toList();
        return ResponseEntity.ok(responses);
    }

    @GetMapping("/gift-cards/{code}/balance")
    public ResponseEntity<Map<String, Object>> getGiftCardBalance(
            @PathVariable String code,
            @RequestParam UUID merchantId) {
        log.info("GET /api/pricing/gift-cards/{}/balance - Checking balance for merchant: {}", code, merchantId);
        BigDecimal balance = pricingService.getGiftCardBalance(code, merchantId);
        String maskedCode = maskCode(code);
        log.info("Gift card {} balance: {}", maskedCode, balance);
        return ResponseEntity.ok(Map.of(
                "code", maskedCode,
                "balance", balance,
                "isValid", balance.compareTo(BigDecimal.ZERO) > 0
        ));
    }

    @GetMapping("/discounts/{code}/balance")
    public ResponseEntity<Map<String, Object>> getDiscountBalance(
            @PathVariable String code,
            @RequestParam UUID merchantId) {
        log.info("GET /api/pricing/discounts/{}/balance - Checking balance for merchant: {}", code, merchantId);
        Discount discount = pricingService.getDiscountByCode(code, merchantId);
        String maskedCode = maskCode(code);
        return ResponseEntity.ok(Map.of(
                "code", maskedCode,
                "balance", discount.getValue(),
                "discountType", discount.getDiscountType(),
                "reusable", discount.getReusable(),
                "isValid", discount.isValid()
        ));
    }

    private TaxResponse mapToTaxResponse(Tax tax) {
        return TaxResponse.builder()
                .id(tax.getId())
                .name(tax.getName())
                .type(tax.getType())
                .value(tax.getValue())
                .isActive(tax.getIsActive())
                .merchantId(tax.getMerchant().getId())
                .displayValue(tax.getDisplayValue())
                .build();
    }

    private DiscountResponse mapToDiscountResponse(Discount discount) {
        List<UUID> productIds = List.of();
        List<UUID> serviceIds = List.of();

        // Only access eligibleProducts if it's initialized (avoid LazyInitializationException)
        if (discount.getEligibleProducts() != null && Hibernate.isInitialized(discount.getEligibleProducts())) {
            productIds = discount.getEligibleProducts().stream()
                    .map(p -> p.getId())
                    .collect(Collectors.toList());
        }

        // Only access eligibleServices if it's initialized (avoid LazyInitializationException)
        if (discount.getEligibleServices() != null && Hibernate.isInitialized(discount.getEligibleServices())) {
            serviceIds = discount.getEligibleServices().stream()
                    .map(s -> s.getId())
                    .collect(Collectors.toList());
        }

        return DiscountResponse.builder()
                .id(discount.getId())
                .name(discount.getName())
                .code(discount.getCode())
                .discountType(discount.getDiscountType())
                .value(discount.getValue())
                .reusable(discount.getReusable())
                .isActive(discount.getIsActive())
                .effectiveFrom(discount.getEffectiveFrom())
                .effectiveTo(discount.getEffectiveTo())
                .eligibleProductIds(productIds)
                .eligibleServiceIds(serviceIds)
                .build();
    }

    private String maskCode(String code) {
        if (code == null || code.length() <= 4) {
            return code;
        }
        return code.substring(0, 2) + "****" + code.substring(code.length() - 2);
    }
}
