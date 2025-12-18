package com.sales.pos_system.pricing.service;

import com.sales.pos_system.catalog.entity.Product;
import com.sales.pos_system.catalog.repository.ProductRepository;
import com.sales.pos_system.catalog.repository.ServiceRepository;
import com.sales.pos_system.merchant.entity.Merchant;
import com.sales.pos_system.merchant.repository.MerchantRepository;
import com.sales.pos_system.pricing.dto.*;
import com.sales.pos_system.pricing.entity.*;
import com.sales.pos_system.pricing.repository.DiscountRepository;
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
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class PricingServiceImpl implements PricingService {

    private final TaxRepository taxRepository;
    private final DiscountRepository discountRepository;
    private final MerchantRepository merchantRepository;
    private final ProductRepository productRepository;
    private final ServiceRepository serviceRepository;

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
                // Collect all taxes from this line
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

        // Separate FLAT and PERCENTAGE taxes
        List<Tax> flatTaxes = taxes.stream()
                .filter(t -> t.getType() == Tax.TaxType.FLAT)
                .collect(Collectors.toList());
        List<Tax> percentageTaxes = taxes.stream()
                .filter(t -> t.getType() == Tax.TaxType.PERCENTAGE)
                .collect(Collectors.toList());

        // Calculate FLAT taxes first (value is already in cents)
        int flatTaxCents = flatTaxes.stream()
                .mapToInt(t -> t.calculateTaxCents(0))
                .sum();

        // Base for percentage taxes = subtotal + flat taxes
        int percentageBase = subtotalCents + flatTaxCents;

        // Calculate PERCENTAGE taxes on the combined base
        int percentageTaxCents = percentageTaxes.stream()
                .mapToInt(t -> t.calculateTaxCents(percentageBase))
                .sum();

        log.debug("Tax calculation: subtotal={}, flat={}, percentageBase={}, percentage={}, total={}",
                subtotalCents, flatTaxCents, percentageBase, percentageTaxCents, flatTaxCents + percentageTaxCents);

        return flatTaxCents + percentageTaxCents;
    }

    @Override
    public Tax createTax(UUID merchantId, TaxCreateRequest request) {
        log.info("Creating tax for merchant: {} with name: {}, type: {}, value: {}",
                merchantId, request.getName(), request.getType(), request.getValue());
        Merchant merchant = merchantRepository.findById(merchantId)
                .orElseThrow(() -> {
                    log.error("Merchant not found: {}", merchantId);
                    return new EntityNotFoundException("Merchant not found: " + merchantId);
                });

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
        log.debug("Updating tax: {}", taxId);
        Tax tax = taxRepository.findById(taxId)
                .orElseThrow(() -> {
                    log.error("Tax not found: {}", taxId);
                    return new EntityNotFoundException("Tax not found: " + taxId);
                });

        if (request.getName() != null) {
            tax.setName(request.getName());
        }
        if (request.getType() != null) {
            tax.setType(request.getType());
        }
        if (request.getValue() != null) {
            tax.setValue(request.getValue());
        }
        if (request.getIsActive() != null) {
            tax.setIsActive(request.getIsActive());
        }

        Tax updatedTax = taxRepository.save(tax);
        log.info("Tax updated successfully: {}", taxId);
        return updatedTax;
    }

    @Override
    @Transactional(readOnly = true)
    public Tax getTaxById(UUID id) {
        log.debug("Fetching tax with ID: {}", id);
        return taxRepository.findById(id)
                .orElseThrow(() -> {
                    log.error("Tax not found: {}", id);
                    return new EntityNotFoundException("Tax not found: " + id);
                });
    }

    @Override
    @Transactional(readOnly = true)
    public List<Tax> getActiveTaxes(UUID merchantId) {
        log.debug("Fetching active taxes for merchant: {}", merchantId);
        List<Tax> taxes = taxRepository.findActiveTaxesByMerchantId(merchantId);
        log.info("Found {} active taxes for merchant: {}", taxes.size(), merchantId);
        return taxes;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Tax> getAllTaxes(UUID merchantId) {
        log.debug("Fetching all taxes for merchant: {}", merchantId);
        List<Tax> taxes = taxRepository.findAllByMerchantId(merchantId);
        log.info("Found {} total taxes for merchant: {}", taxes.size(), merchantId);
        return taxes;
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Tax> getActiveTaxesPaged(UUID merchantId, Pageable pageable) {
        return taxRepository.findActiveTaxesByMerchantId(merchantId, pageable);
    }

    @Override
    public void deactivateTax(UUID taxId) {
        log.debug("Deactivating tax: {}", taxId);
        Tax tax = taxRepository.findById(taxId)
                .orElseThrow(() -> {
                    log.error("Tax not found: {}", taxId);
                    return new EntityNotFoundException("Tax not found: " + taxId);
                });

        tax.setIsActive(false);
        taxRepository.save(tax);
        log.info("Tax {} deactivated", taxId);
    }

    @Override
    public Discount createDiscount(UUID merchantId, DiscountCreateRequest request) {
        log.info("Creating discount for merchant: {} with code: {}, type: {}, reusable: {}",
                merchantId, request.getCode(), request.getDiscountType(), request.getReusable());

        Merchant merchant = merchantRepository.findById(merchantId)
                .orElseThrow(() -> {
                    log.error("Merchant not found: {}", merchantId);
                    return new EntityNotFoundException("Merchant not found: " + merchantId);
                });

        // Check for duplicate code within merchant
        if (request.getCode() != null && !request.getCode().isBlank()) {
            if (discountRepository.existsByCodeAndMerchantId(request.getCode(), merchantId)) {
                log.error("Discount code already exists: {} for merchant: {}", request.getCode(), merchantId);
                throw new IllegalArgumentException("Discount code already exists: " + request.getCode());
            }
        }

        // Load eligible products if specified
        Set<Product> eligibleProducts = new HashSet<>();
        if (request.getEligibleProductIds() != null && !request.getEligibleProductIds().isEmpty()) {
            for (UUID productId : request.getEligibleProductIds()) {
                Product product = productRepository.findById(productId)
                        .orElseThrow(() -> {
                            log.error("Product not found: {}", productId);
                            return new EntityNotFoundException("Product not found: " + productId);
                        });
                eligibleProducts.add(product);
            }
            log.debug("Discount will be eligible for {} products", eligibleProducts.size());
        }

        // Load eligible services if specified
        Set<com.sales.pos_system.catalog.entity.Service> eligibleServices = new HashSet<>();
        if (request.getEligibleServiceIds() != null && !request.getEligibleServiceIds().isEmpty()) {
            for (UUID serviceId : request.getEligibleServiceIds()) {
                com.sales.pos_system.catalog.entity.Service service = serviceRepository.findById(serviceId)
                        .orElseThrow(() -> {
                            log.error("Service not found: {}", serviceId);
                            return new EntityNotFoundException("Service not found: " + serviceId);
                        });
                eligibleServices.add(service);
            }
            log.debug("Discount will be eligible for {} services", eligibleServices.size());
        }

        Boolean reusable = request.getReusable() != null ? request.getReusable() : true;

        Discount discount = Discount.builder()
                .merchant(merchant)
                .name(request.getName())
                .code(request.getCode())
                .discountType(request.getDiscountType())
                .value(request.getValue())
                .reusable(reusable)
                .effectiveFrom(request.getEffectiveFrom())
                .effectiveTo(request.getEffectiveTo())
                .isActive(true)
                .eligibleProducts(eligibleProducts)
                .eligibleServices(eligibleServices)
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

        if (!discount.isValid()) {
            log.warn("Discount code: {} is not valid", code);
            throw new IllegalStateException("Discount is not valid");
        }

        log.info("Discount code: {} validated successfully", code);
        return discount;
    }

    @Override
    @Transactional(readOnly = true)
    public Discount getDiscountByCode(String code, UUID merchantId) {
        log.debug("Fetching discount by code: {} for merchant: {}", code, merchantId);
        return discountRepository.findByCodeAndMerchantId(code, merchantId)
                .orElseThrow(() -> {
                    log.error("Discount not found with code: {} for merchant: {}", code, merchantId);
                    return new EntityNotFoundException("Discount not found with code: " + code);
                });
    }

    @Override
    @Transactional(readOnly = true)
    public List<Discount> getActiveDiscounts(UUID merchantId) {
        log.debug("Fetching active discounts for merchant: {}", merchantId);
        List<Discount> discounts = discountRepository.findByMerchantIdAndIsActiveTrue(merchantId);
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

        if (!discount.isValid()) {
            log.error("Discount {} is not valid", discountId);
            throw new IllegalStateException("Discount is not valid");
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

    @Override
    @Transactional(readOnly = true)
    public List<Discount> getGiftCards(UUID merchantId) {
        log.debug("Fetching gift cards for merchant: {}", merchantId);
        List<Discount> giftCards = discountRepository.findGiftCardsByMerchantId(merchantId);
        log.info("Found {} gift cards for merchant: {}", giftCards.size(), merchantId);
        return giftCards;
    }

    @Override
    @Transactional(readOnly = true)
    public BigDecimal getGiftCardBalance(String code, UUID merchantId) {
        log.debug("Getting gift card balance for code: {} merchant: {}", code, merchantId);
        Discount discount = discountRepository.findByCodeAndMerchantId(code, merchantId)
                .orElseThrow(() -> {
                    log.error("Gift card not found with code: {} for merchant: {}", code, merchantId);
                    return new EntityNotFoundException("Gift card not found with code: " + code);
                });

        if (!discount.isGiftCard()) {
            log.error("Discount {} is not a gift card", code);
            throw new IllegalStateException("Discount is not a gift card");
        }

        return discount.getValue();
    }

    @Override
    @Transactional(readOnly = true)
    public Discount getGiftCardByCode(String code, UUID merchantId) {
        log.debug("Getting gift card by code: {} for merchant: {}", code, merchantId);
        Discount discount = discountRepository.findByCodeAndMerchantId(code, merchantId)
                .orElse(null);

        if (discount == null || !discount.isGiftCard()) {
            log.warn("Gift card not found or not a gift card: {} for merchant: {}", code, merchantId);
            return null;
        }

        return discount;
    }

    @Override
    public Discount deductFromDiscount(UUID discountId, BigDecimal amount) {
        log.debug("Deducting {} from discount: {}", amount, discountId);
        Discount discount = discountRepository.findById(discountId)
                .orElseThrow(() -> {
                    log.error("Discount not found: {}", discountId);
                    return new EntityNotFoundException("Discount not found: " + discountId);
                });

        if (!discount.isValid()) {
            log.error("Discount {} is not valid for deduction", discountId);
            throw new IllegalStateException("Discount is not valid");
        }

        discount.deductValue(amount);
        Discount saved = discountRepository.save(discount);
        log.info("Deducted {} from discount {}. New balance: {}", amount, discountId, saved.getValue());
        return saved;
    }

    @Override
    public void deactivateDiscount(UUID discountId) {
        log.debug("Deactivating discount: {}", discountId);
        Discount discount = discountRepository.findById(discountId)
                .orElseThrow(() -> {
                    log.error("Discount not found: {}", discountId);
                    return new EntityNotFoundException("Discount not found: " + discountId);
                });

        discount.setIsActive(false);
        discountRepository.save(discount);
        log.info("Discount {} deactivated", discountId);
    }
}
