package com.sales.pos_system.catalog.controller;

import com.sales.pos_system.catalog.dto.*;
import com.sales.pos_system.catalog.entity.Product;
import com.sales.pos_system.catalog.entity.Service;
import com.sales.pos_system.catalog.service.CatalogService;
import jakarta.validation.Valid;

import java.util.List;
import java.util.UUID;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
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
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<ProductResponse> createProduct(
            @RequestParam UUID merchantId,
            @Valid @RequestBody ProductCreateRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                mapToProductResponse(catalogService.createProduct(merchantId, request))
        );
    }

    @GetMapping("/products/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ProductResponse> getProductById(
            @PathVariable UUID id
    ) {
        return ResponseEntity.ok(mapToProductResponse(catalogService.getProductById(id)));
    }

    @GetMapping("/products")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<ProductResponse>> getProductsByMerchant(
            @RequestParam UUID merchantId
    ) {
        List<Product> products = catalogService.getProductsByMerchant(merchantId);
        List<ProductResponse> responses = products.stream()
                .map(this::mapToProductResponse)
                .toList();
        return ResponseEntity.ok(responses);
    }

    @GetMapping("/products/paged")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Page<ProductResponse>> findAllProductsByMerchant(
            @RequestParam UUID merchantId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "name") String sortBy,
            @RequestParam(defaultValue = "true") boolean ascending
    ) {
        Sort sort = ascending ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);
        Page<Product> products = catalogService.findAllProductsByMerchant(merchantId, pageable);
        Page<ProductResponse> responses = products.map(this::mapToProductResponse);
        return ResponseEntity.ok(responses);
    }

    @PatchMapping("/products/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<ProductResponse> updateProduct(
            @PathVariable UUID id,
            @Valid @RequestBody ProductUpdateRequest request
    ) {
        return ResponseEntity.ok(mapToProductResponse(catalogService.updateProduct(id, request)));
    }

    @DeleteMapping("/products/{id}")
    public ResponseEntity<Void> deleteProduct(@PathVariable UUID id) {
        catalogService.deleteProduct(id);
        return ResponseEntity.noContent().build();
    }

    // Services
    @PostMapping("/services")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<ServiceResponse> createService(
            @RequestParam UUID merchantId,
            @Valid @RequestBody ServiceCreateRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                mapToServiceResponse(catalogService.createService(merchantId, request))
        );
    }

    @GetMapping("/services/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ServiceResponse> getServiceById(
            @PathVariable UUID id
    ) {
        return ResponseEntity.ok(mapToServiceResponse(catalogService.getServiceById(id)));
    }

    @GetMapping("/services")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<ServiceResponse>> getServicesByMerchant(
            @RequestParam UUID merchantId
    ) {
        List<Service> services = catalogService.getServicesByMerchant(merchantId);
        List<ServiceResponse> responses = services.stream()
                .map(this::mapToServiceResponse)
                .toList();
        return ResponseEntity.ok(responses);
    }

    @GetMapping("/services/paged")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Page<ServiceResponse>> findAllServicesByMerchant(
            @RequestParam UUID merchantId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "name") String sortBy,
            @RequestParam(defaultValue = "true") boolean ascending
    ) {
        Sort sort = ascending ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);
        Page<Service> services = catalogService.findAllServicesByMerchant(merchantId, pageable);
        Page<ServiceResponse> responses = services.map(this::mapToServiceResponse);
        return ResponseEntity.ok(responses);
    }

    @PatchMapping("/services/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<ServiceResponse> updateService(
            @PathVariable UUID id,
            @Valid @RequestBody ServiceUpdateRequest request
    ) {
        return ResponseEntity.ok(mapToServiceResponse(catalogService.updateService(id, request)));
    }

    @DeleteMapping("/services/{id}")
    public ResponseEntity<Void> deleteService(@PathVariable UUID id) {
        catalogService.deleteService(id);
        return ResponseEntity.noContent().build();
    }

    private ProductResponse mapToProductResponse(Product product) {
        List<ProductResponse.ProductChildInfo> children = null;
        if (product.getChildren() != null && !product.getChildren().isEmpty()) {
            children = product.getChildren().stream()
                    .map(child -> ProductResponse.ProductChildInfo.builder()
                            .id(child.getId())
                            .name(child.getName())
                            .basePrice(child.getBasePrice())
                            .build())
                    .toList();
        }

        return ProductResponse.builder()
                .id(product.getId())
                .name(product.getName())
                .sku(product.getSku())
                .description(product.getDescription())
                .basePrice(product.getBasePrice())
                .taxRateId(product.getTaxRate() != null ? product.getTaxRate().getId() : null)
                .parentId(product.getParent() != null ? product.getParent().getId() : null)
                .parentName(product.getParent() != null ? product.getParent().getName() : null)
                .children(children)
                .build();
    }

    private ServiceResponse mapToServiceResponse(Service service) {
        List<ServiceResponse.ServiceChildInfo> children = null;
        if (service.getChildren() != null && !service.getChildren().isEmpty()) {
            children = service.getChildren().stream()
                    .map(child -> ServiceResponse.ServiceChildInfo.builder()
                            .id(child.getId())
                            .name(child.getName())
                            .basePrice(child.getBasePrice())
                            .build())
                    .toList();
        }

        return ServiceResponse.builder()
                .id(service.getId())
                .name(service.getName())
                .description(service.getDescription())
                .durationMinutes(service.getDurationMinutes())
                .basePrice(service.getBasePrice())
                .taxRateId(service.getTaxRate() != null ? service.getTaxRate().getId() : null)
                .isFee(service.getIsFee())
                .parentId(service.getParent() != null ? service.getParent().getId() : null)
                .parentName(service.getParent() != null ? service.getParent().getName() : null)
                .children(children)
                .build();
    }
}
