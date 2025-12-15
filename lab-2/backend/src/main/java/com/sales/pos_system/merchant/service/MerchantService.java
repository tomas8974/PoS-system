package com.sales.pos_system.merchant.service;

import com.sales.pos_system.merchant.dto.MerchantCreateRequest;
import com.sales.pos_system.merchant.dto.MerchantUpdateRequest;
import com.sales.pos_system.merchant.entity.*;

import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface MerchantService {

    Merchant createMerchant(MerchantCreateRequest request);

    Merchant getMerchantById(UUID id);

    List<Merchant> getAllMerchants();

    Page<Merchant> findAllMerchants(Pageable pageable);

    Merchant updateMerchant(UUID id, MerchantUpdateRequest request);

    void deleteMerchant(UUID id);

    // Feature flag checks
    boolean isInventoryEnabled(UUID merchantId);

    boolean isSmsEnabled(UUID merchantId);
}
