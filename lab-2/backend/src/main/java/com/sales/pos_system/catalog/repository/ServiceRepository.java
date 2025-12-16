package com.sales.pos_system.catalog.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.sales.pos_system.catalog.entity.Service;

@Repository
public interface ServiceRepository extends JpaRepository<Service, UUID> {

    @EntityGraph(attributePaths = {"children", "parent"})
    List<Service> findByMerchantId(UUID merchantId);

    @Query("SELECT DISTINCT s FROM Service s LEFT JOIN FETCH s.children LEFT JOIN FETCH s.parent WHERE s.merchant.id = :merchantId")
    Page<Service> findAllServicesByMerchantId(@Param("merchantId") UUID merchantId, Pageable pageable);

    /**
     * Find a service by ID with children and parent eagerly loaded.
     */
    @Query("SELECT s FROM Service s LEFT JOIN FETCH s.children LEFT JOIN FETCH s.parent WHERE s.id = :id")
    Optional<Service> findByIdWithChildren(@Param("id") UUID id);

    Optional<Service> findByIdAndMerchantId(UUID id, UUID merchantId);

    /**
     * Find root-level services (no parent) for a merchant.
     */
    List<Service> findByMerchantIdAndParentIsNull(UUID merchantId);

    /**
     * Find children of a specific parent service.
     */
    List<Service> findByParentId(UUID parentId);
}
