package com.sales.pos_system.inventory.service;

import com.sales.pos_system.common.exception.BusinessException;
import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.inventory.dto.*;
import com.sales.pos_system.inventory.entity.StockItem;
import com.sales.pos_system.inventory.repository.StockItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class InventoryServiceImpl implements InventoryService {

    private final StockItemRepository stockItemRepository;

    @Override
    @Transactional(readOnly = true)
    public StockItemResponse getStockByProductId(UUID productId) {
        StockItem stockItem = stockItemRepository.findByProductId(productId)
            .orElseThrow(() -> new ResourceNotFoundException("Stock item not found for product: " + productId));
        return mapToResponse(stockItem);
    }

    @Override
    @Transactional(readOnly = true)
    public List<StockItemResponse> getStockByMerchant(UUID merchantId) {
        return stockItemRepository.findByMerchantId(merchantId).stream()
            .map(this::mapToResponse)
            .toList();
    }

    @Override
    public StockItemResponse updateStock(UUID productId, StockUpdateRequest request) {
        // TODO: Implement stock update
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public void reserveStock(UUID productId, int quantity) {
        StockItem stockItem = stockItemRepository.findByProductId(productId)
            .orElseThrow(() -> new ResourceNotFoundException("Stock item not found for product: " + productId));

        if (!stockItem.hasAvailableStock(quantity)) {
            throw new BusinessException("Insufficient stock for product: " + productId);
        }

        stockItem.reserveStock(quantity);
        stockItemRepository.save(stockItem);
    }

    @Override
    public void commitReservation(UUID productId, int quantity) {
        StockItem stockItem = stockItemRepository.findByProductId(productId)
            .orElseThrow(() -> new ResourceNotFoundException("Stock item not found for product: " + productId));

        stockItem.commitReservation(quantity);
        stockItemRepository.save(stockItem);
    }

    @Override
    public void releaseReservation(UUID productId, int quantity) {
        StockItem stockItem = stockItemRepository.findByProductId(productId)
            .orElseThrow(() -> new ResourceNotFoundException("Stock item not found for product: " + productId));

        stockItem.releaseReservation(quantity);
        stockItemRepository.save(stockItem);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean hasAvailableStock(UUID productId, int quantity) {
        return stockItemRepository.findByProductId(productId)
            .map(item -> item.hasAvailableStock(quantity))
            .orElse(false);
    }

    @Override
    public void restockItem(UUID productId, int quantity) {
        StockItem stockItem = stockItemRepository.findByProductId(productId)
            .orElseThrow(() -> new ResourceNotFoundException("Stock item not found for product: " + productId));

        stockItem.setQuantityOnHand(stockItem.getQuantityOnHand() + quantity);
        stockItemRepository.save(stockItem);
    }

    private StockItemResponse mapToResponse(StockItem stockItem) {
        return StockItemResponse.builder()
            .id(stockItem.getId())
            .productId(stockItem.getProduct().getId())
            .quantityOnHand(stockItem.getQuantityOnHand())
            .reservedQuantity(stockItem.getReservedQuantity())
            .availableQuantity(stockItem.getAvailableQuantity())
            .build();
    }
}
