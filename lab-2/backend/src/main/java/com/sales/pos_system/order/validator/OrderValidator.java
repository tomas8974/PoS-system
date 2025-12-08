package com.sales.pos_system.order.validator;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.springframework.stereotype.Component;

import com.sales.pos_system.catalog.dto.CatalogItemInfo;
import com.sales.pos_system.catalog.service.CatalogService;
import com.sales.pos_system.common.enums.CatalogItemType;
import com.sales.pos_system.common.enums.EmployeeType;
import com.sales.pos_system.common.enums.UserStatus;
import com.sales.pos_system.common.exception.BusinessException;
import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.merchant.entity.Merchant;
import com.sales.pos_system.order.dto.OrderLineCreateRequest;
import com.sales.pos_system.order.entity.*;
import com.sales.pos_system.user.service.UserService;

import lombok.RequiredArgsConstructor;

@RequiredArgsConstructor
@Component
public class OrderValidator {

    private final CatalogService catalogService;
    private final UserService userService;

    public void validateOrderLineRequest(OrderLineCreateRequest item) {

        if (item.getProductId() == null && item.getServiceId() == null) {
            throw new BusinessException("Order line must specify either a productId or serviceId.");
        }
    
        if (item.getProductId() != null && item.getServiceId() != null) {
            throw new BusinessException("Order line cannot have both productId and serviceId.");
        }
        if (item.getQuantity() <= 0) {
            throw new BusinessException("Quantity must be greater than zero.");
        }
        if (item.getServiceId() != null && item.getEmployeeId() == null) { 
            throw new BusinessException("Employee ID is required for service items."); 
        }
        if (item.getProductId() != null && item.getEmployeeId() != null){
            throw new BusinessException("Employee ID should not be specified for product items.");
        }
    }

    public void validateNoDuplicateLine(Order order, OrderLineCreateRequest request) {
        String newKey = toUniqueKey(request);
    
        boolean exists = order.getLines().stream()
            .map(this::toUniqueKey)
            .anyMatch(k -> k.equals(newKey));
    
        if (exists) {
            throw new BusinessException("This product/service is already in the order.");
        }
    }

    public void resolveAndValidateProductService(Merchant merchant, OrderLineCreateRequest item) {
        CatalogItemInfo info = resolveCatalogItem(item);
        validateTypeMatchesRequest(info, item);
        validateCatalogItemPrice(info);
    
        if (item.getProductId() != null) {
            validateProductOwnership(merchant, item.getProductId());
        } else {
            validateServiceRequest(merchant, item);
        }
    }
    
    public void resolveAndValidateProductsServices(Merchant merchant, List<OrderLineCreateRequest> items) {
        for (OrderLineCreateRequest item : items) {
            resolveAndValidateProductService(merchant, item);
        }
    }

    public void validateDuplicateItems(List<OrderLineCreateRequest> items) {
        Set<String> seen = new HashSet<>();
    
        for (OrderLineCreateRequest item : items) {
            String key = toUniqueKey(item);
    
            if (!seen.add(key)) {
                throw new BusinessException("Duplicate product/service in order: " + key);
            }
        }
    }
    
    private CatalogItemInfo resolveCatalogItem(OrderLineCreateRequest item) {
        UUID id = item.getProductId() != null ? item.getProductId() : item.getServiceId();
    
        List<CatalogItemInfo> infos = catalogService.resolveItems(Collections.singletonList(id));
        if (infos.isEmpty() || infos.get(0) == null || infos.get(0).getType() == null) {
            throw new ResourceNotFoundException("Catalog item", id);
        }
        return infos.get(0);
    }
    
    private void validateTypeMatchesRequest(CatalogItemInfo info, OrderLineCreateRequest item) {
        if (item.getProductId() != null && info.getType() != CatalogItemType.PRODUCT) {
            throw new BusinessException("Expected PRODUCT but got SERVICE for id: " + item.getProductId());
        }
    
        if (item.getServiceId() != null && info.getType() != CatalogItemType.SERVICE) {
            throw new BusinessException("Expected SERVICE but got PRODUCT for id: " + item.getServiceId());
        }
    }

    private void validateCatalogItemPrice(CatalogItemInfo info) {
        if (info.getPrice() == null || info.getPrice().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException("Catalog item has invalid price: " + info.getName());
        }
    }
    
    private void validateProductOwnership(Merchant merchant, UUID productId) {
        var product = catalogService.getProductById(productId);
        if (!product.getMerchant().getId().equals(merchant.getId())) {
            throw new BusinessException("This merchant has no such product: " + productId);
        }
    }
    
    private void validateServiceRequest(Merchant merchant, OrderLineCreateRequest item) {
        var service = catalogService.getServiceById(item.getServiceId());
        if (!service.getMerchant().getId().equals(merchant.getId())) {
            throw new BusinessException("This merchant has no such service: " + service.getId());
        }
    
        if (item.getEmployeeId() != null) {
            validateEmployee(merchant, item.getEmployeeId());
        }
    }

    private void validateEmployee(Merchant merchant, UUID employeeId) {
        var employee = userService.getUserById(employeeId);
    
        if (!employee.getMerchant().getId().equals(merchant.getId())) {
            throw new BusinessException("This employee does not belong to this merchant");
        }
        if (employee.getStatus() != UserStatus.ACTIVE) {
            throw new BusinessException("The employee is not active");
        }
        if (employee.getEmployeeType() != EmployeeType.BEAUTY_SPA) {
            throw new BusinessException("The employee is not a beauty spa specialist.");
        }
    }

    private String toUniqueKey(OrderLineCreateRequest item) {
        if (item.getProductId() != null) return "P-" + item.getProductId();
        return "S-" + item.getServiceId();
    }
    
    private String toUniqueKey(OrderLine line) {
        if (line.getProduct() != null) return "P-" + line.getProduct().getId();
        return "S-" + line.getService().getId();
    }
}
