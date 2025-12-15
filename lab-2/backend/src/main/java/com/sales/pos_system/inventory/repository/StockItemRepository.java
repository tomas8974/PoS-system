package com.sales.pos_system.inventory.repository;

import com.sales.pos_system.inventory.entity.StockItem;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface StockItemRepository extends JpaRepository<StockItem, UUID> {

    Optional<StockItem> findByProductId(UUID productId);

    List<StockItem> findByMerchantId(UUID merchantId);

    Page<StockItem> findAllStockItemsByMerchantId(UUID merchantId, Pageable pageable);
}
