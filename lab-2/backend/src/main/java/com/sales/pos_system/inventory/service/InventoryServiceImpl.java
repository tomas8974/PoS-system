package com.sales.pos_system.inventory.service;

import com.sales.pos_system.audit.service.AuditService;
import com.sales.pos_system.common.exception.BusinessException;
import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.inventory.dto.*;
import com.sales.pos_system.inventory.entity.StockItem;
import com.sales.pos_system.inventory.repository.StockItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class InventoryServiceImpl implements InventoryService {

    private final StockItemRepository stockItemRepository;
    private final AuditService auditService;

    @Override
    @Transactional(readOnly = true)
    public StockItem getStockByProductId(UUID productId) {
        StockItem stockItem = stockItemRepository.findByProductId(productId)
            .orElseThrow(() -> new ResourceNotFoundException("Stock item not found for product: " + productId));
        return stockItem;
    }

    @Override
    @Transactional(readOnly = true)
    public List<StockItem> getStockByMerchant(UUID merchantId) {
        return stockItemRepository.findByMerchantId(merchantId).stream()
            .toList();
    }

    @Override
    public StockItem updateStock(UUID productId, StockUpdateRequest request) {
        StockItem stockItem = stockItemRepository.findByProductId(productId)
            .orElseThrow(() -> new ResourceNotFoundException("Stock item not found for product: " + productId));

        // Validate new quantity is not negative
        if (request.getQuantityOnHand() < 0) {
            throw new BusinessException("Quantity on hand cannot be negative");
        }

        // Ensure new quantity can accommodate existing reservations
        if (request.getQuantityOnHand() < stockItem.getReservedQuantity()) {
            throw new BusinessException("Cannot reduce stock below reserved quantity. Reserved: " + stockItem.getReservedQuantity());
        }

        Map<String, Object> dataBefore = buildStockAuditData(stockItem);

        stockItem.setQuantityOnHand(request.getQuantityOnHand());
        StockItem saved = stockItemRepository.save(stockItem);

        // Audit log: stock updated
        auditService.logAction(
                null, // System action
                "inventory.updated",
                "StockItem",
                saved.getId(),
                dataBefore,
                buildStockAuditData(saved)
        );

        return saved;
    }

    @Override
    public void reserveStock(UUID productId, int quantity) {
        StockItem stockItem = stockItemRepository.findByProductId(productId)
            .orElseThrow(() -> new ResourceNotFoundException("Stock item not found for product: " + productId));

        if (!stockItem.hasAvailableStock(quantity)) {
            throw new BusinessException("Insufficient stock for product: " + productId);
        }

        Map<String, Object> dataBefore = buildStockAuditData(stockItem);

        stockItem.reserveStock(quantity);
        StockItem saved = stockItemRepository.save(stockItem);

        // Audit log: stock reserved
        auditService.logAction(
                null, // System action (triggered by order)
                "inventory.reserved",
                "StockItem",
                saved.getId(),
                dataBefore,
                buildStockAuditData(saved)
        );
    }

    @Override
    public void commitReservation(UUID productId, int quantity) {
        StockItem stockItem = stockItemRepository.findByProductId(productId)
            .orElseThrow(() -> new ResourceNotFoundException("Stock item not found for product: " + productId));

        Map<String, Object> dataBefore = buildStockAuditData(stockItem);

        stockItem.commitReservation(quantity);
        StockItem saved = stockItemRepository.save(stockItem);

        // Audit log: reservation committed
        auditService.logAction(
                null, // System action (triggered by order close)
                "inventory.committed",
                "StockItem",
                saved.getId(),
                dataBefore,
                buildStockAuditData(saved)
        );
    }

    @Override
    public void releaseReservation(UUID productId, int quantity) {
        StockItem stockItem = stockItemRepository.findByProductId(productId)
            .orElseThrow(() -> new ResourceNotFoundException("Stock item not found for product: " + productId));

        Map<String, Object> dataBefore = buildStockAuditData(stockItem);

        stockItem.releaseReservation(quantity);
        StockItem saved = stockItemRepository.save(stockItem);

        // Audit log: reservation released
        auditService.logAction(
                null, // System action (triggered by order cancel)
                "inventory.released",
                "StockItem",
                saved.getId(),
                dataBefore,
                buildStockAuditData(saved)
        );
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

        Map<String, Object> dataBefore = buildStockAuditData(stockItem);

        stockItem.setQuantityOnHand(stockItem.getQuantityOnHand() + quantity);
        StockItem saved = stockItemRepository.save(stockItem);

        // Audit log: item restocked
        auditService.logAction(
                null, // System action
                "inventory.restocked",
                "StockItem",
                saved.getId(),
                dataBefore,
                buildStockAuditData(saved)
        );
    }

    private Map<String, Object> buildStockAuditData(StockItem stockItem) {
        Map<String, Object> data = new HashMap<>();
        data.put("stockItemId", stockItem.getId().toString());
        data.put("productId", stockItem.getProduct().getId().toString());
        data.put("merchantId", stockItem.getMerchant().getId().toString());
        data.put("quantityOnHand", stockItem.getQuantityOnHand());
        data.put("reservedQuantity", stockItem.getReservedQuantity());
        data.put("availableQuantity", stockItem.getAvailableQuantity());
        return data;
    }
}
