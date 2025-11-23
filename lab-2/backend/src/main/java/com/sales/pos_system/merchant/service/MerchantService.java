package com.sales.pos_system.merchant.service;

import com.sales.pos_system.merchant.dto.MerchantCreateRequest;
import com.sales.pos_system.merchant.dto.MerchantResponse;
import com.sales.pos_system.merchant.dto.MerchantUpdateRequest;

import java.util.List;
import java.util.UUID;

public interface MerchantService {

    MerchantResponse createMerchant(MerchantCreateRequest request);

    MerchantResponse getMerchantById(UUID id);

    List<MerchantResponse> getAllMerchants();

    MerchantResponse updateMerchant(UUID id, MerchantUpdateRequest request);

    void deleteMerchant(UUID id);

    // Feature flag checks
    boolean isInventoryEnabled(UUID merchantId);

    boolean isSmsEnabled(UUID merchantId);
}
