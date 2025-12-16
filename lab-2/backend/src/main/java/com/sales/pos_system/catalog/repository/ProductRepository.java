package com.sales.pos_system.catalog.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.sales.pos_system.catalog.entity.Product;

@Repository
public interface ProductRepository extends JpaRepository<Product, UUID> {

    @EntityGraph(attributePaths = {"children", "parent"})
    List<Product> findByMerchantId(UUID merchantId);

    Page<Product> findAllProductsByMerchantId(UUID merchantId, Pageable pageable);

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
