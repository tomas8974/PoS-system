package com.sales.pos_system.inventory.service;

import com.sales.pos_system.inventory.dto.*;
import com.sales.pos_system.inventory.entity.*;

import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Page;

public interface InventoryService {

    // Stock management
    StockItem createStock(UUID productId, UUID merchantId);

    StockItem getStockByProductId(UUID productId);

    List<StockItem> getStockByMerchant(UUID merchantId);

    Page<StockItem> findAllStockItemsByMerchant(UUID merchantId, Pageable pageable);

    StockItem updateStock(UUID productId, StockUpdateRequest request);

    // Reservation flow (two-phase commit)
    void reserveStock(UUID productId, int quantity);

    void commitReservation(UUID productId, int quantity);

    void releaseReservation(UUID productId, int quantity);

    // Check availability
    boolean hasAvailableStock(UUID productId, int quantity);

    // Restock (for returns)
    void restockItem(UUID productId, int quantity);

    public void deleteStockItem(UUID productId);
}
