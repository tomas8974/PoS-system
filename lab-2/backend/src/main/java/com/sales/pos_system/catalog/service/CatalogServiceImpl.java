package com.sales.pos_system.catalog.service;

import com.sales.pos_system.catalog.dto.*;
import com.sales.pos_system.catalog.entity.Product;
import com.sales.pos_system.catalog.entity.Service;
import com.sales.pos_system.catalog.repository.ProductRepository;
import com.sales.pos_system.catalog.repository.ServiceRepository;
import com.sales.pos_system.common.enums.CatalogItemType;
import com.sales.pos_system.common.exception.BusinessException;
import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.inventory.service.InventoryService;
import com.sales.pos_system.merchant.entity.Merchant;
import com.sales.pos_system.merchant.service.MerchantService;
import com.sales.pos_system.pricing.entity.TaxRate;
import com.sales.pos_system.pricing.repository.TaxRateRepository;
import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@org.springframework.stereotype.Service
@RequiredArgsConstructor
@Transactional
public class CatalogServiceImpl implements CatalogService {

    private final ProductRepository productRepository;
    private final ServiceRepository serviceRepository;
    private final MerchantService merchantService;
    private final TaxRateRepository taxRateRepository;
    private final InventoryService inventoryService;

    @Override
    public Product createProduct(UUID merchantId, ProductCreateRequest request) {
        Merchant merchant = merchantService.getMerchantById(merchantId);
        TaxRate taxRate = null;
        if (request.getTaxRateId() != null) {
            taxRate = taxRateRepository.findById(request.getTaxRateId())
                    .orElseThrow(() -> new ResourceNotFoundException("Tax Rate", request.getTaxRateId()));
        }

        // Handle parent product for sub-variants
        Product parentProduct = null;
        if (request.getParentId() != null) {
            parentProduct = productRepository.findById(request.getParentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Parent Product", request.getParentId()));
            // Validate parent belongs to same merchant
            if (!parentProduct.getMerchant().getId().equals(merchantId)) {
                throw new BusinessException("Parent product belongs to a different merchant");
            }
        }

        Product newProduct = Product.builder()
                .merchant(merchant)
                .name(request.getName())
                .sku(request.getSku())
                .description(request.getDescription())
                .basePrice(request.getBasePrice())
                .taxRate(taxRate)
                .parent(parentProduct)
                .build();

        var savedProduct = productRepository.save(newProduct);

        // creates stock for the product, quantity set to 0
        if (merchant.isInventoryEnabled()) {
            inventoryService.createStock(savedProduct.getId(), merchant.getId());
        }

        return savedProduct;
    }

    @Override
    @Transactional(readOnly = true)
    public Product getProductById(UUID id) {
        Product product = productRepository.findByIdWithChildren(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", id));
        return product;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Product> getProductsByMerchant(UUID merchantId) {
        List<Product> products = productRepository.findByMerchantId(merchantId);
        return products;
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Product> findAllProductsByMerchant(UUID merchantId, Pageable pageable) {
        return productRepository.findAllProductsByMerchantId(merchantId, pageable);
    }

    @Override
    public Product updateProduct(UUID id, ProductUpdateRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", id));
        product.setName(request.getName());
        product.setDescription(request.getDescription());
        product.setBasePrice(request.getBasePrice());

        // Handle parent update
        if (request.getParentId() != null) {
            // Prevent setting self as parent
            if (request.getParentId().equals(id)) {
                throw new BusinessException("A product cannot be its own parent");
            }
            Product parentProduct = productRepository.findById(request.getParentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Parent Product", request.getParentId()));
            // Validate parent belongs to same merchant
            if (!parentProduct.getMerchant().getId().equals(product.getMerchant().getId())) {
                throw new BusinessException("Parent product belongs to a different merchant");
            }
            product.setParent(parentProduct);
        }

        return product;
    }

    @Override
    public void deleteProduct(UUID id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", id));
        if (merchantService.isInventoryEnabled(product.getMerchant().getId())) {
            inventoryService.deleteStockItem(id);
        }
        productRepository.delete(product);
    }

    @Override
    public Service createService(UUID merchantId, ServiceCreateRequest request) {
        Merchant merchant = merchantService.getMerchantById(merchantId);
        TaxRate taxRate = null;
        if (request.getTaxRateId() != null) {
            taxRate = taxRateRepository.findById(request.getTaxRateId())
                    .orElseThrow(() -> new ResourceNotFoundException("Tax Rate", request.getTaxRateId()));
        }

        // Handle parent service for sub-variants
        Service parentService = null;
        if (request.getParentId() != null) {
            parentService = serviceRepository.findById(request.getParentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Parent Service", request.getParentId()));
            // Validate parent belongs to same merchant
            if (!parentService.getMerchant().getId().equals(merchantId)) {
                throw new BusinessException("Parent service belongs to a different merchant");
            }
        }

        Service newService = Service.builder()
                .merchant(merchant)
                .name(request.getName())
                .description(request.getDescription())
                .durationMinutes(request.getDurationMinutes())
                .basePrice(request.getBasePrice())
                .taxRate(taxRate)
                .isFee(request.getIsFee() != null ? request.getIsFee() : false)
                .parent(parentService)
                .build();

        var savedService = serviceRepository.save(newService);
        return savedService;
    }

    @Override
    @Transactional(readOnly = true)
    public Service getServiceById(UUID id) {
        Service service = serviceRepository.findByIdWithChildren(id)
                .orElseThrow(() -> new ResourceNotFoundException("Service", id));
        return service;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Service> getServicesByMerchant(UUID merchantId) {
        List<Service> services = serviceRepository.findByMerchantId(merchantId);
        return services;
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Service> findAllServicesByMerchant(UUID merchantId, Pageable pageable) {
        return serviceRepository.findAllServicesByMerchantId(merchantId, pageable);
    }

    @Override
    public Service updateService(UUID id, ServiceUpdateRequest request) {
        Service service = serviceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Service", id));
        service.setName(request.getName());
        service.setDescription(request.getDescription());
        service.setDurationMinutes(request.getDurationMinutes());
        service.setBasePrice(request.getBasePrice());
        if (request.getIsFee() != null) {
            service.setIsFee(request.getIsFee());
        }

        // Handle parent update
        if (request.getParentId() != null) {
            // Prevent setting self as parent
            if (request.getParentId().equals(id)) {
                throw new BusinessException("A service cannot be its own parent");
            }
            Service parentService = serviceRepository.findById(request.getParentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Parent Service", request.getParentId()));
            // Validate parent belongs to same merchant
            if (!parentService.getMerchant().getId().equals(service.getMerchant().getId())) {
                throw new BusinessException("Parent service belongs to a different merchant");
            }
            service.setParent(parentService);
        }

        return service;
    }

    @Override
    public void deleteService(UUID id) {
        Service service = serviceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Service", id));
        serviceRepository.delete(service);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CatalogItemInfo> resolveItems(List<UUID> itemIds) {
        // Return pricing and tax info for each item
        List<CatalogItemInfo> catalogItems = new ArrayList<>();
        for (UUID id : itemIds) {
            Service service = serviceRepository.findById(id).orElse(null);
            Product product = productRepository.findById(id).orElse(null);
            CatalogItemType type = null;
            String name = "";
            BigDecimal price = BigDecimal.ZERO;
            UUID taxRateId = null;
            if (service != null) {
                type = CatalogItemType.SERVICE;
                name = service.getName();
                price = service.getBasePrice();
                taxRateId = service.getTaxRate() != null ? service.getTaxRate().getId() : null;
            } else if (product != null) {
                type = CatalogItemType.PRODUCT;
                name = product.getName();
                price = product.getBasePrice();
                taxRateId = product.getTaxRate() != null ? product.getTaxRate().getId() : null;
            }
            CatalogItemInfo catalogItem = CatalogItemInfo.builder()
                    .id(id)
                    .name(name)
                    .type(type)
                    .price(price)
                    .taxRateId(taxRateId)
                    .build();
            catalogItems.add(catalogItem);
        }
        return catalogItems;
    }
}
