package com.sales.pos_system.merchant.service;

import com.sales.pos_system.common.enums.UserRole;
import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.merchant.dto.MerchantCreateRequest;
import com.sales.pos_system.merchant.dto.MerchantResponse;
import com.sales.pos_system.merchant.dto.MerchantUpdateRequest;
import com.sales.pos_system.merchant.entity.Merchant;
import com.sales.pos_system.merchant.repository.MerchantRepository;
import com.sales.pos_system.user.dto.UserCreateRequest;
import com.sales.pos_system.user.service.UserService;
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
    private final UserService userService;

    @Override
    public MerchantResponse createMerchant(MerchantCreateRequest request) {
        Merchant newMerchant = Merchant.builder()
                .name(request.getName())
                .email(request.getEmail())
                .build();

        var savedMerchant = merchantRepository.save(newMerchant);

        var response = userService.createUser(UserCreateRequest.builder()
                .merchantId(savedMerchant.getId())
                .email(request.getEmail())
                .fullName(request.getName())
                .role(UserRole.OWNER)
                .password(request.getPassword())
                .build());

        newMerchant.setOwnerUserId(response.getId());
        savedMerchant = merchantRepository.save(newMerchant);

        return mapToResponse(savedMerchant);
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
        Merchant merchant = merchantRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Merchant", id));
        merchant.setName(request.getName());
        merchant.setEmail(request.getEmail());
        merchant.setPhone(request.getPhone());
        merchant.setAddress(request.getAddress());
        merchant.setPlan(request.getPlan());
        var updatedMerchant = merchantRepository.save(merchant);

        return mapToResponse(updatedMerchant);
    }

    @Override
    public void deleteMerchant(UUID id) {
        Merchant merchant = merchantRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Merchant", id));
        merchantRepository.delete(merchant);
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
