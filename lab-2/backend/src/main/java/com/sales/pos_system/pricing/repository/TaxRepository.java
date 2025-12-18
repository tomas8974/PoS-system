package com.sales.pos_system.pricing.repository;

import com.sales.pos_system.pricing.entity.Tax;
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
public interface TaxRepository extends JpaRepository<Tax, UUID> {

    /**
     * Find all active taxes for a merchant.
     */
    @Query("SELECT t FROM Tax t WHERE t.merchant.id = :merchantId AND t.isActive = true ORDER BY t.name")
    List<Tax> findActiveTaxesByMerchantId(@Param("merchantId") UUID merchantId);

    /**
     * Find all active taxes for a merchant (paginated).
     */
    @Query("SELECT t FROM Tax t WHERE t.merchant.id = :merchantId AND t.isActive = true")
    Page<Tax> findActiveTaxesByMerchantId(@Param("merchantId") UUID merchantId, Pageable pageable);

    /**
     * Find all taxes for a merchant (including inactive).
     */
    @Query("SELECT t FROM Tax t WHERE t.merchant.id = :merchantId ORDER BY t.isActive DESC, t.name")
    List<Tax> findAllByMerchantId(@Param("merchantId") UUID merchantId);

    /**
     * Find a tax by ID and merchant ID (for access control).
     */
    Optional<Tax> findByIdAndMerchantId(UUID id, UUID merchantId);

    /**
     * Find active taxes by merchant and type.
     */
    @Query("SELECT t FROM Tax t WHERE t.merchant.id = :merchantId AND t.type = :type AND t.isActive = true ORDER BY t.name")
    List<Tax> findActiveTaxesByMerchantIdAndType(@Param("merchantId") UUID merchantId, @Param("type") Tax.TaxType type);

    /**
     * Find multiple taxes by their IDs.
     */
    @Query("SELECT t FROM Tax t WHERE t.id IN :ids AND t.isActive = true")
    List<Tax> findAllByIdInAndIsActiveTrue(@Param("ids") List<UUID> ids);
}
