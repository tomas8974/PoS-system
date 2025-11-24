package com.sales.pos_system.catalog.controller;

import com.sales.pos_system.catalog.dto.*;
import com.sales.pos_system.catalog.service.CatalogService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/catalog")
@RequiredArgsConstructor
public class CatalogController {

    private final CatalogService catalogService;

    // Products
    @PostMapping("/products")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER')")
    public ResponseEntity<ProductResponse> createProduct(
        @RequestParam UUID merchantId,
        @Valid @RequestBody ProductCreateRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
            catalogService.createProduct(merchantId, request)
        );
    }

    @GetMapping("/products/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ProductResponse> getProductById(
        @PathVariable UUID id
    ) {
        return ResponseEntity.ok(catalogService.getProductById(id));
    }

    @GetMapping("/products")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<ProductResponse>> getProductsByMerchant(
        @RequestParam UUID merchantId
    ) {
        return ResponseEntity.ok(
            catalogService.getProductsByMerchant(merchantId)
        );
    }

    @PatchMapping("/products/{id}")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER')")
    public ResponseEntity<ProductResponse> updateProduct(
        @PathVariable UUID id,
        @Valid @RequestBody ProductUpdateRequest request
    ) {
        return ResponseEntity.ok(catalogService.updateProduct(id, request));
    }

    // Services
    @PostMapping("/services")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER')")
    public ResponseEntity<ServiceResponse> createService(
        @RequestParam UUID merchantId,
        @Valid @RequestBody ServiceCreateRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
            catalogService.createService(merchantId, request)
        );
    }

    @GetMapping("/services/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ServiceResponse> getServiceById(
        @PathVariable UUID id
    ) {
        return ResponseEntity.ok(catalogService.getServiceById(id));
    }

    @GetMapping("/services")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<ServiceResponse>> getServicesByMerchant(
        @RequestParam UUID merchantId
    ) {
        return ResponseEntity.ok(
            catalogService.getServicesByMerchant(merchantId)
        );
    }

    @PatchMapping("/services/{id}")
    @PreAuthorize("hasAnyRole('OWNER', 'MANAGER')")
    public ResponseEntity<ServiceResponse> updateService(
        @PathVariable UUID id,
        @Valid @RequestBody ServiceUpdateRequest request
    ) {
        return ResponseEntity.ok(catalogService.updateService(id, request));
    }
}
