package com.sales.pos_system.catalog.service;

import com.sales.pos_system.catalog.dto.*;
import com.sales.pos_system.catalog.entity.*;

import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface CatalogService {

    // Products
    Product createProduct(UUID merchantId, ProductCreateRequest request);

    Product getProductById(UUID id);

    List<Product> getProductsByMerchant(UUID merchantId);

    Page<Product> findAllProductsByMerchant(UUID merchantId, Pageable pageable);

    Product updateProduct(UUID id, ProductUpdateRequest request);

    void deleteProduct(UUID id);

    // Services
    Service createService(UUID merchantId, ServiceCreateRequest request);

    Service getServiceById(UUID id);

    List<Service> getServicesByMerchant(UUID merchantId);

    Page<Service> findAllServicesByMerchant(UUID merchantId, Pageable pageable);

    Service updateService(UUID id, ServiceUpdateRequest request);

    void deleteService(UUID id);

    // Resolve items for order (validates and returns pricing info)
    List<CatalogItemInfo> resolveItems(List<UUID> itemIds);
}
