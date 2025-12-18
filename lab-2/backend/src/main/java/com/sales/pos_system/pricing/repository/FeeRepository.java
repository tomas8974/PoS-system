package com.sales.pos_system.pricing.repository;

import com.sales.pos_system.pricing.entity.Fee;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface FeeRepository extends JpaRepository<Fee, UUID> {

    /**
     * Find all active fees for a merchant.
     */
    @Query("SELECT f FROM Fee f WHERE f.merchant.id = :merchantId AND f.isActive = true ORDER BY f.name")
    List<Fee> findActiveFeesByMerchantId(@Param("merchantId") UUID merchantId);

    /**
     * Find all active fees for a merchant (paginated).
     */
    @Query("SELECT f FROM Fee f WHERE f.merchant.id = :merchantId AND f.isActive = true")
    Page<Fee> findActiveFeesByMerchantId(@Param("merchantId") UUID merchantId, Pageable pageable);

    /**
     * Find all fees for a merchant (including inactive).
     */
    @Query("SELECT f FROM Fee f WHERE f.merchant.id = :merchantId ORDER BY f.isActive DESC, f.name")
    List<Fee> findAllByMerchantId(@Param("merchantId") UUID merchantId);

    /**
     * Find a fee by ID and merchant ID (for access control).
     */
    Optional<Fee> findByIdAndMerchantId(UUID id, UUID merchantId);

    /**
     * Find multiple fees by their IDs.
     */
    @Query("SELECT f FROM Fee f WHERE f.id IN :ids AND f.isActive = true")
    List<Fee> findAllByIdInAndIsActiveTrue(@Param("ids") List<UUID> ids);
}
