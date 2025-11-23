package com.sales.pos_system.pricing.repository;

import com.sales.pos_system.pricing.entity.Discount;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface DiscountRepository extends JpaRepository<Discount, UUID> {

    List<Discount> findByMerchantId(UUID merchantId);

    Optional<Discount> findByCode(String code);

    List<Discount> findByMerchantIdAndIsActiveTrue(UUID merchantId);
}
