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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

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
        if (items == null || items.isEmpty()) {
            return PricingResponse.builder()
                    .subtotalCents(BigDecimal.ZERO)
                    .taxCents(BigDecimal.ZERO)
                    .serviceChargeCents(BigDecimal.ZERO)
                    .discountCents(BigDecimal.ZERO)
                    .totalCents(BigDecimal.ZERO)
                    .build();
        }

        // Calculate subtotal from line items (lineTotalCents already includes quantity * unitPriceCents)
        int subtotalCents = items.stream()
                .mapToInt(OrderLine::getLineTotalCents)
                .sum();

        // Calculate tax for each line based on its associated tax rate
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

        // Service charge is not implemented (set to 0)
        int serviceChargeCents = 0;

        // Discount is not applied here - would need to be passed in or calculated separately
        int discountCents = 0;

        int totalCents = subtotalCents + taxCents + serviceChargeCents - discountCents;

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
        Merchant merchant = merchantRepository.findById(merchantId)
                .orElseThrow(() -> new EntityNotFoundException("Merchant not found: " + merchantId));

        TaxRate taxRate = TaxRate.builder()
                .merchant(merchant)
                .name(request.getName())
                .ratePercent(request.getRatePercent())
                .effectiveFrom(request.getEffectiveFrom())
                .effectiveTo(request.getEffectiveTo())
                .build();

        return taxRateRepository.save(taxRate);
    }

    @Override
    @Transactional(readOnly = true)
    public TaxRate getTaxRateById(UUID id) {
        return taxRateRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("TaxRate not found: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<TaxRate> getActiveTaxRates(UUID merchantId) {
        return taxRateRepository.findActiveTaxRates(merchantId, LocalDateTime.now());
    }

    @Override
    public Discount createDiscount(UUID merchantId, DiscountCreateRequest request) {
        Merchant merchant = merchantRepository.findById(merchantId)
                .orElseThrow(() -> new EntityNotFoundException("Merchant not found: " + merchantId));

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

        return discountRepository.save(discount);
    }

    @Override
    @Transactional(readOnly = true)
    public Discount validateDiscountCode(String code) {
        if (code == null || code.isBlank()) {
            throw new IllegalArgumentException("Discount code cannot be empty");
        }

        Discount discount = discountRepository.findByCode(code)
                .orElseThrow(() -> new EntityNotFoundException("Discount not found with code: " + code));

        // Check if discount is active
        if (!Boolean.TRUE.equals(discount.getIsActive())) {
            throw new IllegalStateException("Discount is not active");
        }

        // Check validity dates
        LocalDateTime now = LocalDateTime.now();
        if (discount.getEffectiveFrom() != null && now.isBefore(discount.getEffectiveFrom())) {
            throw new IllegalStateException("Discount is not yet valid");
        }
        if (discount.getEffectiveTo() != null && now.isAfter(discount.getEffectiveTo())) {
            throw new IllegalStateException("Discount has expired");
        }

        return discount;
    }

    @Override
    @Transactional(readOnly = true)
    public int applyDiscount(UUID discountId, int subtotalCents) {
        Discount discount = discountRepository.findById(discountId)
                .orElseThrow(() -> new EntityNotFoundException("Discount not found: " + discountId));

        // Validate discount is active and within date range
        if (!Boolean.TRUE.equals(discount.getIsActive())) {
            throw new IllegalStateException("Discount is not active");
        }

        LocalDateTime now = LocalDateTime.now();
        if (discount.getEffectiveFrom() != null && now.isBefore(discount.getEffectiveFrom())) {
            throw new IllegalStateException("Discount is not yet valid");
        }
        if (discount.getEffectiveTo() != null && now.isAfter(discount.getEffectiveTo())) {
            throw new IllegalStateException("Discount has expired");
        }

        // Calculate discount amount based on type
        if (discount.getDiscountType() == Discount.DiscountType.PERCENTAGE) {
            BigDecimal rate = discount.getValue()
                    .divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
            return BigDecimal.valueOf(subtotalCents)
                    .multiply(rate)
                    .setScale(0, RoundingMode.HALF_UP)
                    .intValue();
        } else if (discount.getDiscountType() == Discount.DiscountType.FIXED_AMOUNT) {
            // Discount value is in whole currency units, convert to cents
            int discountCents = discount.getValue()
                    .multiply(BigDecimal.valueOf(100))
                    .setScale(0, RoundingMode.HALF_UP)
                    .intValue();
            // Don't allow discount to exceed subtotal
            return Math.min(discountCents, subtotalCents);
        }

        return 0;
    }
}
