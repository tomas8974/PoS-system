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

import com.sales.pos_system.catalog.entity.Product;

@Repository
public interface ProductRepository extends JpaRepository<Product, UUID> {

    @EntityGraph(attributePaths = {"children", "parent"})
    List<Product> findByMerchantId(UUID merchantId);

    @Query("SELECT DISTINCT p FROM Product p LEFT JOIN FETCH p.children LEFT JOIN FETCH p.parent WHERE p.merchant.id = :merchantId")
    Page<Product> findAllProductsByMerchantId(@Param("merchantId") UUID merchantId, Pageable pageable);

    /**
     * Find a product by ID with children and parent eagerly loaded.
     */
    @Query("SELECT p FROM Product p LEFT JOIN FETCH p.children LEFT JOIN FETCH p.parent WHERE p.id = :id")
    Optional<Product> findByIdWithChildren(@Param("id") UUID id);

    Optional<Product> findByIdAndMerchantId(UUID id, UUID merchantId);

    Optional<Product> findBySku(String sku);

    /**
     * Find root-level products (no parent) for a merchant.
     */
    List<Product> findByMerchantIdAndParentIsNull(UUID merchantId);

    /**
     * Find children of a specific parent product.
     */
    List<Product> findByParentId(UUID parentId);
}
