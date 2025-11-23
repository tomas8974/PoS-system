package com.sales.pos_system.merchant.service;

import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.merchant.dto.MerchantCreateRequest;
import com.sales.pos_system.merchant.dto.MerchantResponse;
import com.sales.pos_system.merchant.dto.MerchantUpdateRequest;
import com.sales.pos_system.merchant.entity.Merchant;
import com.sales.pos_system.merchant.repository.MerchantRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class MerchantServiceImpl implements MerchantService {

    private final MerchantRepository merchantRepository;

    @Override
    public MerchantResponse createMerchant(MerchantCreateRequest request) {
        // TODO: Implement merchant creation
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    @Transactional(readOnly = true)
    public MerchantResponse getMerchantById(UUID id) {
        Merchant merchant = merchantRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Merchant", id));
        return mapToResponse(merchant);
    }

    @Override
    @Transactional(readOnly = true)
    public List<MerchantResponse> getAllMerchants() {
        return merchantRepository.findAll().stream()
            .map(this::mapToResponse)
            .toList();
    }

    @Override
    public MerchantResponse updateMerchant(UUID id, MerchantUpdateRequest request) {
        // TODO: Implement merchant update
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public void deleteMerchant(UUID id) {
        // TODO: Implement merchant deletion
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isInventoryEnabled(UUID merchantId) {
        Merchant merchant = merchantRepository.findById(merchantId)
            .orElseThrow(() -> new ResourceNotFoundException("Merchant", merchantId));
        return merchant.isInventoryEnabled();
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isSmsEnabled(UUID merchantId) {
        Merchant merchant = merchantRepository.findById(merchantId)
            .orElseThrow(() -> new ResourceNotFoundException("Merchant", merchantId));
        return merchant.isSmsEnabled();
    }

    private MerchantResponse mapToResponse(Merchant merchant) {
        return MerchantResponse.builder()
            .id(merchant.getId())
            .name(merchant.getName())
            .email(merchant.getEmail())
            .phone(merchant.getPhone())
            .plan(merchant.getPlan())
            .build();
    }
}
