package com.sales.pos_system.merchant.service;

import com.sales.pos_system.common.enums.UserRole;
import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.merchant.dto.MerchantCreateRequest;
import com.sales.pos_system.merchant.dto.MerchantUpdateRequest;
import com.sales.pos_system.merchant.entity.Merchant;
import com.sales.pos_system.merchant.repository.AdminMerchantRepository;
import com.sales.pos_system.merchant.repository.MerchantRepository;
import com.sales.pos_system.user.dto.UserCreateRequest;
import com.sales.pos_system.user.entity.User;
import com.sales.pos_system.user.service.UserService;
import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class MerchantServiceImpl implements MerchantService {

    private final MerchantRepository merchantRepository;
    private final AdminMerchantRepository adminMerchantRepository;
    private final UserService userService;

    @Override
    public Merchant createMerchant(MerchantCreateRequest request) {
        Merchant newMerchant = Merchant.builder()
                .name(request.getName())
                .email(request.getEmail())
                .build();

        var savedMerchant = merchantRepository.save(newMerchant);

        var response = userService.createUser(UserCreateRequest.builder()
                .merchantId(savedMerchant.getId())
                .email(request.getEmail())
                .fullName(request.getName())
                .role(UserRole.ADMIN)
                .password(request.getPassword())
                .build());

        newMerchant.setOwnerUserId(response.getId());
        savedMerchant = merchantRepository.save(newMerchant);

        return savedMerchant;
    }

    @Override
    @Transactional(readOnly = true)
    public Merchant getMerchantById(UUID id) {
        Merchant merchant = merchantRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Merchant", id));
        return merchant;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Merchant> getAllMerchants() {
        return merchantRepository.findAll().stream()
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Merchant> findAllMerchants(Pageable pageable) {
        return merchantRepository.findAll(pageable);
    }

    @Override
    public Merchant updateMerchant(UUID id, MerchantUpdateRequest request) {
        Merchant merchant = merchantRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Merchant", id));
        merchant.setName(request.getName());
        merchant.setEmail(request.getEmail());
        merchant.setPhone(request.getPhone());
        merchant.setAddress(request.getAddress());
        merchant.setPlan(request.getPlan());
        var updatedMerchant = merchantRepository.save(merchant);

        return updatedMerchant;
    }

    @Override
    public void deleteMerchant(UUID id) {
        Merchant merchant = merchantRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Merchant", id));
        merchantRepository.delete(merchant);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Merchant> getAccessibleMerchants(User user) {
        // Super admin (root user) can see all merchants
        if (user.isSuperAdmin()) {
            return merchantRepository.findAll();
        }

        UserRole role = user.getRole();

        // ADMIN can only see merchants they're linked to via admin_merchants
        if (role == UserRole.ADMIN) {
            List<UUID> merchantIds = adminMerchantRepository.findMerchantIdsByAdminId(user.getId());
            if (merchantIds.isEmpty()) {
                // Fallback: if no admin_merchants entries, return their own merchant
                return List.of(user.getMerchant());
            }
            return merchantRepository.findAllById(merchantIds);
        }

        // MANAGER and EMPLOYEE can only see their own merchant
        return List.of(user.getMerchant());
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
}
