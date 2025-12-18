package com.sales.pos_system.inventory.controller;

import com.sales.pos_system.inventory.dto.*;
import com.sales.pos_system.inventory.entity.StockItem;
import com.sales.pos_system.inventory.service.InventoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/inventory")
@RequiredArgsConstructor
public class InventoryController {

    private final InventoryService inventoryService;

    @PostMapping("/{productId}/{merchantId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<StockItemResponse> createStock(@PathVariable UUID productId,
                                                         @PathVariable UUID merchantId) {
        return ResponseEntity.ok(mapToResponse(inventoryService.createStock(productId, merchantId)));
    }

    @GetMapping("/product/{productId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<StockItemResponse> getStockByProductId(@PathVariable UUID productId) {
        return ResponseEntity.ok(mapToResponse(inventoryService.getStockByProductId(productId)));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<List<StockItemResponse>> getStockByMerchant(@RequestParam UUID merchantId) {
        List<StockItem> stockItems = inventoryService.getStockByMerchant(merchantId);
        List<StockItemResponse> responses = stockItems.stream()
                .map(this::mapToResponse)
                .toList();
        return ResponseEntity.ok(responses);
    }

    @GetMapping("/paged")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<Page<StockItemResponse>> findAllStockItemsByMerchant(
            @RequestParam UUID merchantId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "product.name") String sortBy,
            @RequestParam(defaultValue = "true") boolean ascending
    ) {
        Sort sort = ascending ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);
        Page<StockItem> services = inventoryService.findAllStockItemsByMerchant(merchantId, pageable);
        Page<StockItemResponse> responses = services.map(this::mapToResponse);
        return ResponseEntity.ok(responses);
    }

    @PatchMapping("/product/{productId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<StockItemResponse> updateStock(
            @PathVariable UUID productId,
            @Valid @RequestBody StockUpdateRequest request) {
        return ResponseEntity.ok(mapToResponse(inventoryService.updateStock(productId, request)));
    }

    @GetMapping("/product/{productId}/availability")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<Boolean> checkAvailability(
            @PathVariable UUID productId,
            @RequestParam int quantity) {
        return ResponseEntity.ok(inventoryService.hasAvailableStock(productId, quantity));
    }

    @PostMapping("/restock")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<Void> restockItem(@RequestParam UUID productId, @RequestParam int quantity) {
        inventoryService.restockItem(productId, quantity);
        return ResponseEntity.ok().build();
    }

    private StockItemResponse mapToResponse(StockItem stockItem) {
        return StockItemResponse.builder()
                .id(stockItem.getId())
                .productId(stockItem.getProduct().getId())
                .productName(stockItem.getProduct().getName())
                .productSku(stockItem.getProduct().getSku())
                .quantityOnHand(stockItem.getQuantityOnHand())
                .reservedQuantity(stockItem.getReservedQuantity())
                .availableQuantity(stockItem.getAvailableQuantity())
                .build();
    }
}
