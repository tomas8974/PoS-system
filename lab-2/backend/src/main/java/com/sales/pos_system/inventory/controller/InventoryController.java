package com.sales.pos_system.inventory.controller;

import com.sales.pos_system.inventory.dto.*;
import com.sales.pos_system.inventory.service.InventoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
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

    @GetMapping("/product/{productId}")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<StockItemResponse> getStockByProductId(@PathVariable UUID productId) {
        return ResponseEntity.ok(inventoryService.getStockByProductId(productId));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER')")
    public ResponseEntity<List<StockItemResponse>> getStockByMerchant(@RequestParam UUID merchantId) {
        return ResponseEntity.ok(inventoryService.getStockByMerchant(merchantId));
    }

    @PatchMapping("/product/{productId}")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER')")
    public ResponseEntity<StockItemResponse> updateStock(
            @PathVariable UUID productId,
            @Valid @RequestBody StockUpdateRequest request) {
        return ResponseEntity.ok(inventoryService.updateStock(productId, request));
    }

    @GetMapping("/product/{productId}/availability")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<Boolean> checkAvailability(
            @PathVariable UUID productId,
            @RequestParam int quantity) {
        return ResponseEntity.ok(inventoryService.hasAvailableStock(productId, quantity));
    }
}
