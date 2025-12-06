package com.sales.pos_system.catalog.service;

import com.sales.pos_system.catalog.dto.*;
import com.sales.pos_system.catalog.entity.Product;
import com.sales.pos_system.catalog.entity.Service;
import com.sales.pos_system.catalog.repository.ProductRepository;
import com.sales.pos_system.catalog.repository.ServiceRepository;
import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.merchant.entity.Merchant;
import com.sales.pos_system.merchant.repository.MerchantRepository;
import com.sales.pos_system.pricing.entity.TaxRate;
import com.sales.pos_system.pricing.repository.TaxRateRepository;
import lombok.RequiredArgsConstructor;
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
    private final MerchantRepository merchantRepository;
    private final TaxRateRepository taxRateRepository;

    @Override
    public ProductResponse createProduct(UUID merchantId, ProductCreateRequest request) {
        Merchant merchant = merchantRepository.findById(merchantId)
                .orElseThrow(() -> new ResourceNotFoundException("Merchant", merchantId));
        TaxRate taxRate = null;
        if(request.getTaxRateId() != null) {
            taxRate = taxRateRepository.findById(request.getTaxRateId())
                .orElseThrow(() -> new ResourceNotFoundException("Tax Rate", request.getTaxRateId()));
        }

        Product newProduct = Product.builder()
                .merchant(merchant)
                .name(request.getName())
                .sku(request.getSku())
                .description(request.getDescription())
                .basePrice(request.getBasePrice())
                .taxRate(taxRate)
                .build();

        var savedProduct = productRepository.save(newProduct);

        return ProductResponse.builder()
                .id(savedProduct.getId())
                .name(savedProduct.getName())
                .sku(savedProduct.getSku())
                .description(savedProduct.getDescription())
                .basePrice(savedProduct.getBasePrice())
                .taxRateId(savedProduct.getTaxRate() != null ? savedProduct.getTaxRate().getId() : null)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public ProductResponse getProductById(UUID id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", id));

        return ProductResponse.builder()
                .id(product.getId())
                .name(product.getName())
                .sku(product.getSku())
                .description(product.getDescription())
                .basePrice(product.getBasePrice())
                .taxRateId(product.getTaxRate() != null ? product.getTaxRate().getId() : null)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductResponse> getProductsByMerchant(UUID merchantId) {
        List<Product> products = productRepository.findByMerchantId(merchantId);

        List<ProductResponse> responses = new ArrayList<>();
        for (Product product : products) {
            ProductResponse response = ProductResponse.builder()
                    .id(product.getId())
                    .name(product.getName())
                    .sku(product.getSku())
                    .description(product.getDescription())
                    .basePrice(product.getBasePrice())
                    .taxRateId(product.getTaxRate() != null ? product.getTaxRate().getId() : null)
                    .build();
            responses.add(response);
        }
        return responses;
    }

    @Override
    public ProductResponse updateProduct(UUID id, ProductUpdateRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", id));
        product.setName(request.getName());
        product.setDescription(request.getDescription());
        product.setBasePrice(request.getBasePrice());

        return ProductResponse.builder()
                .id(product.getId())
                .name(product.getName())
                .sku(product.getSku())
                .description(product.getDescription())
                .basePrice(product.getBasePrice())
                .taxRateId(product.getTaxRate() != null ? product.getTaxRate().getId() : null)
                .build();
    }

    @Override
    public void deleteProduct(UUID id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", id));
        productRepository.delete(product);
    }

    @Override
    public ServiceResponse createService(UUID merchantId, ServiceCreateRequest request) {
        Merchant merchant = merchantRepository.findById(merchantId)
                .orElseThrow(() -> new ResourceNotFoundException("Merchant", merchantId));
        TaxRate taxRate = null;
        if(request.getTaxRateId() != null) {
            taxRate = taxRateRepository.findById(request.getTaxRateId())
                    .orElseThrow(() -> new ResourceNotFoundException("Tax Rate", request.getTaxRateId()));
        }


        Service newService = Service.builder()
                .merchant(merchant)
                .name(request.getName())
                .description(request.getDescription())
                .durationMinutes(request.getDurationMinutes())
                .basePrice(request.getBasePrice())
                .taxRate(taxRate)
                .build();

        var savedService = serviceRepository.save(newService);
        return ServiceResponse.builder()
                .id(savedService.getId())
                .name(savedService.getName())
                .description(savedService.getDescription())
                .durationMinutes(savedService.getDurationMinutes())
                .basePrice(savedService.getBasePrice())
                .taxRateId(savedService.getTaxRate() != null ? savedService.getTaxRate().getId() : null)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public ServiceResponse getServiceById(UUID id) {
        Service service = serviceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Service", id));

        return ServiceResponse.builder()
                .id(service.getId())
                .name(service.getName())
                .description(service.getDescription())
                .durationMinutes(service.getDurationMinutes())
                .basePrice(service.getBasePrice())
                .taxRateId(service.getTaxRate() != null ? service.getTaxRate().getId() : null)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ServiceResponse> getServicesByMerchant(UUID merchantId) {
        List<Service> services = serviceRepository.findByMerchantId(merchantId);
        List<ServiceResponse> responses = new ArrayList<>();
        for (Service service : services) {
            ServiceResponse response = ServiceResponse.builder()
                    .id(service.getId())
                    .name(service.getName())
                    .description(service.getDescription())
                    .durationMinutes(service.getDurationMinutes())
                    .basePrice(service.getBasePrice())
                    .taxRateId(service.getTaxRate() != null ? service.getTaxRate().getId() : null)
                    .build();
            responses.add(response);
        }
        return responses;
    }

    @Override
    public ServiceResponse updateService(UUID id, ServiceUpdateRequest request) {
        Service service = serviceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Service", id));
        service.setName(request.getName());
        service.setDescription(request.getDescription());
        service.setDurationMinutes(request.getDurationMinutes());
        service.setBasePrice(request.getBasePrice());

        return ServiceResponse.builder()
                .id(service.getId())
                .name(service.getName())
                .description(service.getDescription())
                .durationMinutes(service.getDurationMinutes())
                .basePrice(service.getBasePrice())
                .taxRateId(service.getTaxRate() != null ? service.getTaxRate().getId() : null)
                .build();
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
            String type = "";
            String name = "";
            BigDecimal price = BigDecimal.ZERO;
            UUID taxRateId = null;
            if(service != null) {
                type = "SERVICE";
                name = service.getName();
                price = service.getBasePrice();
                taxRateId = service.getTaxRate() != null ? service.getTaxRate().getId() : null;
            }
            else if (product != null) {
                type = "PRODUCT";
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
