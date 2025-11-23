package com.sales.pos_system.inventory.service;

import com.sales.pos_system.inventory.dto.*;

import java.util.List;
import java.util.UUID;

public interface InventoryService {

    // Stock management
    StockItemResponse getStockByProductId(UUID productId);

    List<StockItemResponse> getStockByMerchant(UUID merchantId);

    StockItemResponse updateStock(UUID productId, StockUpdateRequest request);

    // Reservation flow (two-phase commit)
    void reserveStock(UUID productId, int quantity);

    void commitReservation(UUID productId, int quantity);

    void releaseReservation(UUID productId, int quantity);

    // Check availability
    boolean hasAvailableStock(UUID productId, int quantity);

    // Restock (for returns)
    void restockItem(UUID productId, int quantity);
}
