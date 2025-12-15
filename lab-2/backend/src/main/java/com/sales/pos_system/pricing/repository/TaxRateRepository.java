package com.sales.pos_system.pricing.repository;

import com.sales.pos_system.pricing.entity.TaxRate;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Page;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TaxRateRepository extends JpaRepository<TaxRate, UUID> {

    @Query("SELECT t FROM TaxRate t WHERE t.merchant.id = :merchantId")
    List<TaxRate> findByMerchantId(UUID merchantId);

    @Query("SELECT t FROM TaxRate t WHERE t.merchant.id = :merchantId " +
            "AND t.effectiveFrom <= :date " +
            "AND (t.effectiveTo IS NULL OR t.effectiveTo > :date)")
    List<TaxRate> findActiveTaxRates(UUID merchantId, LocalDateTime date);

    @Query("SELECT t FROM TaxRate t WHERE t.merchant.id = :merchantId " +
            "AND t.effectiveFrom <= :date " +
            "AND (t.effectiveTo IS NULL OR t.effectiveTo > :date)")
    Page<TaxRate> findAllActiveTaxRates(UUID merchantId, LocalDateTime date, Pageable pageable);

    @Query("SELECT t FROM TaxRate t")
    List<TaxRate> findAllTaxRates();

    Optional<TaxRate> findByIdAndMerchantId(UUID id, UUID merchantId);
}
