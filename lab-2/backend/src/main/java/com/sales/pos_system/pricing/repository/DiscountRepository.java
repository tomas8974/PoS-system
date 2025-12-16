package com.sales.pos_system.pricing.repository;

import com.sales.pos_system.pricing.entity.Discount;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface DiscountRepository extends JpaRepository<Discount, UUID> {

    @Query("SELECT d FROM Discount d WHERE d.merchant.id = :merchantId")
    List<Discount> findByMerchantId(UUID merchantId);

    Optional<Discount> findByCode(String code);

    Optional<Discount> findByCodeAndMerchantId(String code, UUID merchantId);

    boolean existsByCodeAndMerchantId(String code, UUID merchantId);

    @Query("SELECT d FROM Discount d WHERE d.merchant.id = :merchantId AND d.isActive = true")
    List<Discount> findByMerchantIdAndIsActiveTrue(UUID merchantId);

    @Query("SELECT d FROM Discount d WHERE d.merchant.id = :merchantId AND d.isActive = true AND d.reusable = true")
    List<Discount> findActiveReusableDiscounts(UUID merchantId);

    @Query("SELECT d FROM Discount d WHERE d.merchant.id = :merchantId AND d.reusable = false")
    List<Discount> findGiftCardsByMerchantId(UUID merchantId);

    @Query("SELECT d FROM Discount d WHERE d.merchant.id = :merchantId AND d.reusable = false AND d.isActive = true")
    List<Discount> findActiveGiftCardsByMerchantId(UUID merchantId);

    @Query("SELECT d FROM Discount d")
    List<Discount> findAllDiscounts();
}
