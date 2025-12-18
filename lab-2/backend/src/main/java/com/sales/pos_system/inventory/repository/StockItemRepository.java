package com.sales.pos_system.inventory.repository;

import com.sales.pos_system.inventory.entity.StockItem;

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
public interface StockItemRepository extends JpaRepository<StockItem, UUID> {

    @Query("SELECT s FROM StockItem s JOIN FETCH s.product WHERE s.product.id = :productId")
    Optional<StockItem> findByProductId(@Param("productId") UUID productId);

    @Query("SELECT s FROM StockItem s JOIN FETCH s.product WHERE s.merchant.id = :merchantId")
    List<StockItem> findByMerchantId(@Param("merchantId") UUID merchantId);

    @Query("SELECT s FROM StockItem s JOIN FETCH s.product WHERE s.merchant.id = :merchantId")
    Page<StockItem> findAllStockItemsByMerchantId(@Param("merchantId") UUID merchantId, Pageable pageable);
}
