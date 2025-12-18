package com.sales.pos_system.pricing.service;

import com.sales.pos_system.catalog.entity.Product;
import com.sales.pos_system.catalog.repository.ProductRepository;
import com.sales.pos_system.merchant.entity.Merchant;
import com.sales.pos_system.merchant.repository.MerchantRepository;
import com.sales.pos_system.pricing.dto.*;
import com.sales.pos_system.pricing.entity.*;
import com.sales.pos_system.pricing.repository.DiscountRepository;
import com.sales.pos_system.pricing.repository.FeeRepository;
import com.sales.pos_system.pricing.repository.TaxRepository;
import com.sales.pos_system.order.entity.OrderLine;
import com.sales.pos_system.order.entity.OrderLineTax;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class PricingServiceImpl implements PricingService {

    private final TaxRepository taxRepository;
    private final FeeRepository feeRepository;
    private final DiscountRepository discountRepository;
    private final MerchantRepository merchantRepository;
    private final ProductRepository productRepository;

    @Override
    @Transactional(readOnly = true)
    public PricingResponse computeTotals(UUID merchantId, Collection<OrderLine> items) {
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

        // Calculate taxes for each line
        int taxCents = 0;
        for (OrderLine line : items) {
            if (line.getTaxes() != null && !line.getTaxes().isEmpty()) {
                List<Tax> lineTaxes = line.getTaxes().stream()
                        .map(OrderLineTax::getTax)
                        .collect(Collectors.toList());
                taxCents += calculateTaxes(line.getLineTotalCents(), lineTaxes);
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
    public int calculateTaxes(int subtotalCents, List<Tax> taxes) {
        if (taxes == null || taxes.isEmpty()) {
            return 0;
        }

        List<Tax> flatTaxes = taxes.stream()
                .filter(t -> t.getType() == Tax.TaxType.FLAT)
                .collect(Collectors.toList());
        List<Tax> percentageTaxes = taxes.stream()
                .filter(t -> t.getType() == Tax.TaxType.PERCENTAGE)
                .collect(Collectors.toList());

        int flatTaxCents = flatTaxes.stream()
                .mapToInt(t -> t.calculateTaxCents(0))
                .sum();

        int percentageBase = subtotalCents + flatTaxCents;

        int percentageTaxCents = percentageTaxes.stream()
                .mapToInt(t -> t.calculateTaxCents(percentageBase))
                .sum();

        return flatTaxCents + percentageTaxCents;
    }

    @Override
    public Tax createTax(UUID merchantId, TaxCreateRequest request) {
        log.info("Creating tax for merchant: {} with name: {}, type: {}, value: {}",
                merchantId, request.getName(), request.getType(), request.getValue());
        Merchant merchant = merchantRepository.findById(merchantId)
                .orElseThrow(() -> new EntityNotFoundException("Merchant not found: " + merchantId));

        Tax tax = Tax.builder()
                .merchant(merchant)
                .name(request.getName())
                .type(request.getType())
                .value(request.getValue())
                .isActive(true)
                .build();

        Tax savedTax = taxRepository.save(tax);
        log.info("Tax created successfully with ID: {}", savedTax.getId());
        return savedTax;
    }

    @Override
    public Tax updateTax(UUID taxId, TaxUpdateRequest request) {
        Tax tax = taxRepository.findById(taxId)
                .orElseThrow(() -> new EntityNotFoundException("Tax not found: " + taxId));

        if (request.getName() != null) tax.setName(request.getName());
        if (request.getType() != null) tax.setType(request.getType());
        if (request.getValue() != null) tax.setValue(request.getValue());
        if (request.getIsActive() != null) tax.setIsActive(request.getIsActive());

        return taxRepository.save(tax);
    }

    @Override
    @Transactional(readOnly = true)
    public Tax getTaxById(UUID id) {
        return taxRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Tax not found: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<Tax> getActiveTaxes(UUID merchantId) {
        return taxRepository.findActiveTaxesByMerchantId(merchantId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Tax> getAllTaxes(UUID merchantId) {
        return taxRepository.findAllByMerchantId(merchantId);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Tax> getActiveTaxesPaged(UUID merchantId, Pageable pageable) {
        return taxRepository.findActiveTaxesByMerchantId(merchantId, pageable);
    }

    @Override
    public void deactivateTax(UUID taxId) {
        Tax tax = taxRepository.findById(taxId)
                .orElseThrow(() -> new EntityNotFoundException("Tax not found: " + taxId));
        tax.setIsActive(false);
        taxRepository.save(tax);
    }

    @Override
    public Discount createDiscount(UUID merchantId, DiscountCreateRequest request) {
        log.info("Creating discount for merchant: {} with code: {}, type: {}, productId: {}",
                merchantId, request.getCode(), request.getDiscountType(), request.getProductId());

        Merchant merchant = merchantRepository.findById(merchantId)
                .orElseThrow(() -> new EntityNotFoundException("Merchant not found: " + merchantId));

        // Check for duplicate code within merchant
        if (request.getCode() != null && !request.getCode().isBlank()) {
            if (discountRepository.existsByCodeAndMerchantId(request.getCode(), merchantId)) {
                throw new IllegalArgumentException("Discount code already exists: " + request.getCode());
            }
        }

        // Load product if specified (item-specific discount)
        Product product = null;
        if (request.getProductId() != null) {
            product = productRepository.findById(request.getProductId())
                    .orElseThrow(() -> new EntityNotFoundException("Product not found: " + request.getProductId()));
        }

        Discount discount = Discount.builder()
                .merchant(merchant)
                .name(request.getName())
                .code(request.getCode())
                .discountType(request.getDiscountType())
                .value(request.getValue())
                .reusable(request.getReusable() != null ? request.getReusable() : true)
                .effectiveFrom(request.getEffectiveFrom())
                .effectiveTo(request.getEffectiveTo())
                .isActive(true)
                .product(product)
                .build();

        Discount savedDiscount = discountRepository.save(discount);
        log.info("Discount created with ID: {} and code: {}", savedDiscount.getId(), savedDiscount.getCode());
        return savedDiscount;
    }

    @Override
    @Transactional(readOnly = true)
    public Discount getDiscountById(UUID id) {
        return discountRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Discount not found with ID: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public Discount validateDiscountCode(String code) {
        if (code == null || code.isBlank()) {
            throw new IllegalArgumentException("Discount code cannot be empty");
        }

        Discount discount = discountRepository.findByCode(code)
                .orElseThrow(() -> new EntityNotFoundException("Discount not found with code: " + code));

        if (!discount.isValid()) {
            throw new IllegalStateException("Discount is not valid");
        }

        return discount;
    }

    @Override
    @Transactional(readOnly = true)
    public Discount getDiscountByCode(String code, UUID merchantId) {
        return discountRepository.findByCodeAndMerchantId(code, merchantId)
                .orElseThrow(() -> new EntityNotFoundException("Discount not found with code: " + code));
    }

    @Override
    @Transactional(readOnly = true)
    public List<Discount> getActiveDiscounts(UUID merchantId) {
        return discountRepository.findByMerchantIdAndIsActiveTrue(merchantId);
    }

    @Override
    @Transactional(readOnly = true)
    public int applyDiscount(UUID discountId, int subtotalCents) {
        Discount discount = discountRepository.findById(discountId)
                .orElseThrow(() -> new EntityNotFoundException("Discount not found: " + discountId));

        if (!discount.isValid()) {
            throw new IllegalStateException("Discount is not valid");
        }

        if (discount.getDiscountType() == Discount.DiscountType.PERCENTAGE) {
            // Value is whole number percentage (e.g., 10 = 10%)
            int discountAmount = (int) Math.round(subtotalCents * discount.getValue() / 100.0);
            log.info("Applied {}% discount on {} cents = {} cents off", discount.getValue(), subtotalCents, discountAmount);
            return discountAmount;
        } else {
            // FIXED_AMOUNT: value is already in cents
            int discountCents = discount.getValue();
            int finalDiscount = Math.min(discountCents, subtotalCents);
            log.info("Applied fixed discount {} cents on {} cents = {} cents off", discountCents, subtotalCents, finalDiscount);
            return finalDiscount;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<Discount> getGiftCards(UUID merchantId) {
        return discountRepository.findGiftCardsByMerchantId(merchantId);
    }

    @Override
    @Transactional(readOnly = true)
    public BigDecimal getGiftCardBalance(String code, UUID merchantId) {
        Discount discount = discountRepository.findByCodeAndMerchantId(code, merchantId)
                .orElseThrow(() -> new EntityNotFoundException("Gift card not found with code: " + code));

        if (!discount.isGiftCard()) {
            throw new IllegalStateException("Discount is not a gift card");
        }

        // Return balance in euros (value is in cents)
        return BigDecimal.valueOf(discount.getValue()).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
    }

    @Override
    @Transactional(readOnly = true)
    public Discount getGiftCardByCode(String code, UUID merchantId) {
        Discount discount = discountRepository.findByCodeAndMerchantId(code, merchantId)
                .orElse(null);

        if (discount == null || !discount.isGiftCard()) {
            return null;
        }

        return discount;
    }

    @Override
    public Discount deductFromDiscount(UUID discountId, BigDecimal amount) {
        Discount discount = discountRepository.findById(discountId)
                .orElseThrow(() -> new EntityNotFoundException("Discount not found: " + discountId));

        if (!discount.isValid()) {
            throw new IllegalStateException("Discount is not valid");
        }

        // Convert euros to cents for deduction
        int amountCents = amount.multiply(BigDecimal.valueOf(100)).intValue();
        discount.deductValue(amountCents);

        Discount saved = discountRepository.save(discount);
        log.info("Deducted {} cents from discount {}. New balance: {} cents", amountCents, discountId, saved.getValue());
        return saved;
    }

    @Override
    public void deactivateDiscount(UUID discountId) {
        Discount discount = discountRepository.findById(discountId)
                .orElseThrow(() -> new EntityNotFoundException("Discount not found: " + discountId));
        discount.setIsActive(false);
        discountRepository.save(discount);
    }

    // Fee management methods

    @Override
    public Fee createFee(UUID merchantId, FeeCreateRequest request) {
        log.info("Creating fee for merchant: {} with name: {}, value: {} cents",
                merchantId, request.getName(), request.getValue());
        Merchant merchant = merchantRepository.findById(merchantId)
                .orElseThrow(() -> new EntityNotFoundException("Merchant not found: " + merchantId));

        Fee fee = Fee.builder()
                .merchant(merchant)
                .name(request.getName())
                .value(request.getValue())
                .isActive(true)
                .build();

        Fee savedFee = feeRepository.save(fee);
        log.info("Fee created successfully with ID: {}", savedFee.getId());
        return savedFee;
    }

    @Override
    public Fee updateFee(UUID feeId, FeeUpdateRequest request) {
        log.info("Updating fee: {}", feeId);
        Fee fee = feeRepository.findById(feeId)
                .orElseThrow(() -> new EntityNotFoundException("Fee not found: " + feeId));

        if (request.getName() != null) {
            fee.setName(request.getName());
        }
        if (request.getValue() != null) {
            fee.setValue(request.getValue());
        }
        if (request.getIsActive() != null) {
            fee.setIsActive(request.getIsActive());
        }

        Fee savedFee = feeRepository.save(fee);
        log.info("Fee updated successfully: {}", feeId);
        return savedFee;
    }

    @Override
    @Transactional(readOnly = true)
    public Fee getFeeById(UUID id) {
        return feeRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Fee not found: " + id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<Fee> getActiveFees(UUID merchantId) {
        return feeRepository.findActiveFeesByMerchantId(merchantId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Fee> getAllFees(UUID merchantId) {
        return feeRepository.findAllByMerchantId(merchantId);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Fee> getActiveFeesPaged(UUID merchantId, Pageable pageable) {
        return feeRepository.findActiveFeesByMerchantId(merchantId, pageable);
    }

    @Override
    public void deactivateFee(UUID feeId) {
        log.info("Deactivating fee: {}", feeId);
        Fee fee = feeRepository.findById(feeId)
                .orElseThrow(() -> new EntityNotFoundException("Fee not found: " + feeId));
        fee.setIsActive(false);
        feeRepository.save(fee);
        log.info("Fee deactivated successfully: {}", feeId);
    }
}
