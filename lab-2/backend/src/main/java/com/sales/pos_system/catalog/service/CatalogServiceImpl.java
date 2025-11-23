package com.sales.pos_system.catalog.service;

import com.sales.pos_system.catalog.dto.*;
import com.sales.pos_system.catalog.repository.ProductRepository;
import com.sales.pos_system.catalog.repository.ServiceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class CatalogServiceImpl implements CatalogService {

    private final ProductRepository productRepository;
    private final ServiceRepository serviceRepository;

    @Override
    public ProductResponse createProduct(UUID merchantId, ProductCreateRequest request) {
        // TODO: Implement product creation
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    @Transactional(readOnly = true)
    public ProductResponse getProductById(UUID id) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductResponse> getProductsByMerchant(UUID merchantId) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public ProductResponse updateProduct(UUID id, ProductUpdateRequest request) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public void deleteProduct(UUID id) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public ServiceResponse createService(UUID merchantId, ServiceCreateRequest request) {
        // TODO: Implement service creation
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    @Transactional(readOnly = true)
    public ServiceResponse getServiceById(UUID id) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    @Transactional(readOnly = true)
    public List<ServiceResponse> getServicesByMerchant(UUID merchantId) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public ServiceResponse updateService(UUID id, ServiceUpdateRequest request) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public void deleteService(UUID id) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    @Transactional(readOnly = true)
    public List<CatalogItemInfo> resolveItems(List<UUID> itemIds) {
        // TODO: Resolve items from product/service repositories
        // Return pricing and tax info for each item
        throw new UnsupportedOperationException("Not yet implemented");
    }
}
