package com.sales.pos_system.pricing.service;

import com.sales.pos_system.merchant.entity.Merchant;
import com.sales.pos_system.merchant.repository.MerchantRepository;
import com.sales.pos_system.pricing.dto.*;
import com.sales.pos_system.pricing.entity.*;
import com.sales.pos_system.pricing.repository.DiscountRepository;
import com.sales.pos_system.pricing.repository.TaxRateRepository;
import com.sales.pos_system.order.entity.OrderLine;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class PricingServiceImpl implements PricingService {

    private final TaxRateRepository taxRateRepository;
    private final DiscountRepository discountRepository;
    private final MerchantRepository merchantRepository;

    @Override
    @Transactional(readOnly = true)
    public PricingResponse computeTotals(UUID merchantId, List<OrderLine> items) {
        log.debug("Computing totals for merchant: {} with {} items", merchantId, items != null ? items.size() : 0);
        if (items == null || items.isEmpty()) {
            log.info("Empty items list for merchant: {}, returning zero totals", merchantId);
            return PricingResponse.builder()
                    .subtotalCents(BigDecimal.ZERO)
                    .taxCents(BigDecimal.ZERO)
                    .serviceChargeCents(BigDecimal.ZERO)
                    .discountCents(BigDecimal.ZERO)
                    .totalCents(BigDecimal.ZERO)
                    .build();
        }

        int subtotalCents = items.stream()
                .mapToInt(OrderLine::getLineTotalCents)
                .sum();
        log.debug("Calculated subtotal: {} cents", subtotalCents);

        int taxCents = 0;
        for (OrderLine line : items) {
            if (line.getTaxRate() != null && line.getTaxRate().getRatePercent() != null) {
                BigDecimal taxRate = line.getTaxRate().getRatePercent()
                        .divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
                int lineTax = BigDecimal.valueOf(line.getLineTotalCents())
                        .multiply(taxRate)
                        .setScale(0, RoundingMode.HALF_UP)
                        .intValue();
                taxCents += lineTax;
            }
        }
        log.debug("Total tax calculated: {} cents", taxCents);

        int serviceChargeCents = 0;

        int discountCents = 0;

        int totalCents = subtotalCents + taxCents + serviceChargeCents - discountCents;
        log.info("Final pricing - Subtotal: {}, Tax: {}, Total: {} cents", subtotalCents, taxCents, totalCents);

        return PricingResponse.builder()
                .subtotalCents(BigDecimal.valueOf(subtotalCents))
                .taxCents(BigDecimal.valueOf(taxCents))
                .serviceChargeCents(BigDecimal.valueOf(serviceChargeCents))
                .discountCents(BigDecimal.valueOf(discountCents))
                .totalCents(BigDecimal.valueOf(totalCents))
                .build();
    }

    @Override
    public TaxRate createTaxRate(UUID merchantId, TaxRateCreateRequest request) {
        log.info("Creating tax rate for merchant: {} with name: {} and rate: {}%", 
                merchantId, request.getName(), request.getRatePercent());
        Merchant merchant = merchantRepository.findById(merchantId)
                .orElseThrow(() -> {
                    log.error("Merchant not found: {}", merchantId);
                    return new EntityNotFoundException("Merchant not found: " + merchantId);
                });

        TaxRate taxRate = TaxRate.builder()
                .merchant(merchant)
                .name(request.getName())
                .ratePercent(request.getRatePercent())
                .effectiveFrom(request.getEffectiveFrom())
                .effectiveTo(request.getEffectiveTo())
                .build();

        TaxRate savedTaxRate = taxRateRepository.save(taxRate);
        log.info("Tax rate created successfully with ID: {}", savedTaxRate.getId());
        return savedTaxRate;
    }

    @Override
    @Transactional(readOnly = true)
    public TaxRate getTaxRateById(UUID id) {
        log.debug("Fetching tax rate with ID: {}", id);
        log.debug("Fetching tax rate with ID: {}", id);
        return taxRateRepository.findById(id)
                .orElseThrow(() -> {
                    log.error("TaxRate not found: {}", id);
                    return new EntityNotFoundException("TaxRate not found: " + id);
                });
    }

    @Override
    @Transactional(readOnly = true)
    public List<TaxRate> getActiveTaxRates(UUID merchantId) {
        log.debug("Fetching active tax rates for merchant: {}", merchantId);
        List<TaxRate> taxRates = taxRateRepository.findActiveTaxRates(merchantId, LocalDateTime.now());
        log.info("Found {} active tax rates for merchant: {}", taxRates.size(), merchantId);
        return taxRates;
    }

    @Override
    @Transactional(readOnly = true)
    public List<TaxRate> getAllTaxRates() {
        log.debug("Fetching all tax rates");
        List<TaxRate> taxRates = taxRateRepository.findAllTaxRates();
        log.info("Found {} total tax rates in database", taxRates.size());
        return taxRates;
    }

    @Override
    @Transactional(readOnly = true)
    public Page<TaxRate> findAllActiveTaxRates(UUID merchantId, Pageable pageable) {
        return taxRateRepository.findAllActiveTaxRates(merchantId, LocalDateTime.now(), pageable);
    }

    @Override
    public Discount createDiscount(UUID merchantId, DiscountCreateRequest request) {
        log.info("Creating discount for merchant: {} with code: {}, type: {}", 
                merchantId, request.getCode(), request.getDiscountType());
        Merchant merchant = merchantRepository.findById(merchantId)
                .orElseThrow(() -> {
                    log.error("Merchant not found: {}", merchantId);
                    return new EntityNotFoundException("Merchant not found: " + merchantId);
                });

        Discount discount = Discount.builder()
                .merchant(merchant)
                .name(request.getName())
                .code(request.getCode())
                .discountType(request.getDiscountType())
                .value(request.getValue())
                .effectiveFrom(request.getEffectiveFrom())
                .effectiveTo(request.getEffectiveTo())
                .isActive(true)
                .build();

        Discount savedDiscount = discountRepository.save(discount);
        log.info("Discount created with ID: {} and code: {}", savedDiscount.getId(), savedDiscount.getCode());
        return savedDiscount;
    }

    @Override
    @Transactional(readOnly = true)
    public Discount getDiscountById(UUID id) {
        log.debug("Fetching discount by ID: {}", id);
        return discountRepository.findById(id)
                .orElseThrow(() -> {
                    log.error("Discount not found with ID: {}", id);
                    return new EntityNotFoundException("Discount not found with ID: " + id);
                });
    }

    @Override
    @Transactional(readOnly = true)
    public Discount validateDiscountCode(String code) {
        log.debug("Validating discount code: {}", code);
        if (code == null || code.isBlank()) {
            log.error("Invalid discount code: null or blank");
            throw new IllegalArgumentException("Discount code cannot be empty");
        }

        Discount discount = discountRepository.findByCode(code)
                .orElseThrow(() -> {
                    log.error("Discount not found with code: {}", code);
                    return new EntityNotFoundException("Discount not found with code: " + code);
                });

        // Check if discount is active
        if (!Boolean.TRUE.equals(discount.getIsActive())) {
            log.warn("Discount code: {} is not active", code);
            throw new IllegalStateException("Discount is not active");
        }

        // Check validity dates
        LocalDateTime now = LocalDateTime.now();
        if (discount.getEffectiveFrom() != null && now.isBefore(discount.getEffectiveFrom())) {
            log.warn("Discount code: {} not yet valid. Effective from: {}", code, discount.getEffectiveFrom());
            throw new IllegalStateException("Discount is not yet valid");
        }
        if (discount.getEffectiveTo() != null && now.isAfter(discount.getEffectiveTo())) {
            log.warn("Discount code: {} has expired. Effective to: {}", code, discount.getEffectiveTo());
            throw new IllegalStateException("Discount has expired");
        }

        log.info("Discount code: {} validated successfully", code);
        return discount;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Discount> getActiveDiscounts(UUID merchantId) {
        log.debug("Fetching active discounts for merchant: {}", merchantId);
        List<Discount> discounts = discountRepository.findByMerchantIdAndIsActiveTrue(merchantId);
        log.info(discounts.toString());
        
        log.info("Found {} active discounts for merchant: {}", discounts.size(), merchantId);
        return discounts;
    }

    @Override
    @Transactional(readOnly = true)
    public int applyDiscount(UUID discountId, int subtotalCents) {
        log.debug("Applying discount: {} to subtotal: {} cents", discountId, subtotalCents);
        Discount discount = discountRepository.findById(discountId)
                .orElseThrow(() -> {
                    log.error("Discount not found: {}", discountId);
                    return new EntityNotFoundException("Discount not found: " + discountId);
                });

        // Validate discount is active and within date range
        if (!Boolean.TRUE.equals(discount.getIsActive())) {
            log.error("Discount {} is not active", discountId);
            throw new IllegalStateException("Discount is not active");
        }

        LocalDateTime now = LocalDateTime.now();
        if (discount.getEffectiveFrom() != null && now.isBefore(discount.getEffectiveFrom())) {
            log.error("Discount {} not yet valid. Effective from: {}", discountId, discount.getEffectiveFrom());
            throw new IllegalStateException("Discount is not yet valid");
        }
        if (discount.getEffectiveTo() != null && now.isAfter(discount.getEffectiveTo())) {
            log.error("Discount {} has expired. Effective to: {}", discountId, discount.getEffectiveTo());
            throw new IllegalStateException("Discount has expired");
        }

        // Calculate discount amount based on type
        if (discount.getDiscountType() == Discount.DiscountType.PERCENTAGE) {
            BigDecimal rate = discount.getValue()
                    .divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
            int discountAmount = BigDecimal.valueOf(subtotalCents)
                    .multiply(rate)
                    .setScale(0, RoundingMode.HALF_UP)
                    .intValue();
            log.info("Applied {}% discount on {} cents = {} cents off", discount.getValue(), subtotalCents, discountAmount);
            return discountAmount;
        } else if (discount.getDiscountType() == Discount.DiscountType.FIXED_AMOUNT) {
            // Discount value is in whole currency units, convert to cents
            int discountCents = discount.getValue()
                    .multiply(BigDecimal.valueOf(100))
                    .setScale(0, RoundingMode.HALF_UP)
                    .intValue();
            // Don't allow discount to exceed subtotal
            int finalDiscount = Math.min(discountCents, subtotalCents);
            log.info("Applied fixed discount {} cents on {} cents = {} cents off", discountCents, subtotalCents, finalDiscount);
            return finalDiscount;
        }

        log.warn("Unknown discount type for discount: {}", discountId);
        return 0;
    }
}
