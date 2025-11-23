package com.sales.pos_system.catalog.service;

import com.sales.pos_system.catalog.dto.*;

import java.util.List;
import java.util.UUID;

public interface CatalogService {

    // Products
    ProductResponse createProduct(UUID merchantId, ProductCreateRequest request);

    ProductResponse getProductById(UUID id);

    List<ProductResponse> getProductsByMerchant(UUID merchantId);

    ProductResponse updateProduct(UUID id, ProductUpdateRequest request);

    void deleteProduct(UUID id);

    // Services
    ServiceResponse createService(UUID merchantId, ServiceCreateRequest request);

    ServiceResponse getServiceById(UUID id);

    List<ServiceResponse> getServicesByMerchant(UUID merchantId);

    ServiceResponse updateService(UUID id, ServiceUpdateRequest request);

    void deleteService(UUID id);

    // Resolve items for order (validates and returns pricing info)
    List<CatalogItemInfo> resolveItems(List<UUID> itemIds);
}
