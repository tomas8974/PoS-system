package com.sales.pos_system.user.service;

import com.sales.pos_system.audit.service.AuditService;
import com.sales.pos_system.common.enums.UserStatus;
import com.sales.pos_system.common.exception.BusinessException;
import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.merchant.repository.MerchantRepository;
import com.sales.pos_system.user.dto.UserCreateRequest;
import com.sales.pos_system.user.dto.UserUpdateRequest;
import com.sales.pos_system.user.entity.User;
import com.sales.pos_system.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final MerchantRepository merchantRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    @Override
    public User createUser(UserCreateRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BusinessException("User with email " + request.getEmail() + " already exists");
        }

        var merchant = merchantRepository.findById(request.getMerchantId())
                .orElseThrow(() -> new ResourceNotFoundException("Merchant", request.getMerchantId()));

        var user = User.builder()
                .merchant(merchant)
                .email(request.getEmail())
                .fullName(request.getFullName())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .role(request.getRole())
                .employeeType(request.getEmployeeType())
                .status(UserStatus.ACTIVE)
                .build();

        var savedUser = userRepository.save(user);

        // Audit log: user created
        auditService.logAction(
                null, // No actor for system registration
                "user.created",
                "User",
                savedUser.getId(),
                null,
                buildUserAuditData(savedUser)
        );

        return savedUser;
    }

    @Override
    @Transactional(readOnly = true)
    public User getUserById(UUID id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", id));
        return user;
    }

    @Override
    @Transactional(readOnly = true)
    public User getUserByEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));
        return user;
    }

    @Override
    @Transactional(readOnly = true)
    public List<User> getUsersByMerchant(UUID merchantId) {
        return userRepository.findByMerchantId(merchantId).stream()
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public Page<User> findAllUsersByMerchant(UUID merchantId, Pageable pageable) {
        return userRepository.findAllUsersByMerchantId(merchantId, pageable);
    }

    @Override
    public User updateUser(UUID id, UserUpdateRequest request) {
        var user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", id));

        Map<String, Object> dataBefore = buildUserAuditData(user);

        if (StringUtils.hasText(request.getFullName())) {
            user.setFullName(request.getFullName());
        }

        if (StringUtils.hasText(request.getEmail())) {
            if (!request.getEmail().equals(user.getEmail()) && userRepository.existsByEmail(request.getEmail())) {
                throw new BusinessException("User with email " + request.getEmail() + " already exists");
            }
            user.setEmail(request.getEmail());
        }

        if (request.getEmployeeType() != null) {
            user.setEmployeeType(request.getEmployeeType());
        }

        var updatedUser = userRepository.save(user);

        // Audit log: user updated
        auditService.logAction(
                null, // Actor would typically come from security context
                "user.updated",
                "User",
                updatedUser.getId(),
                dataBefore,
                buildUserAuditData(updatedUser)
        );

        return updatedUser;
    }

    @Override
    public void deleteUser(UUID id) {
        var user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", id));

        Map<String, Object> dataBefore = buildUserAuditData(user);

        user.setStatus(UserStatus.TERMINATED);
        var savedUser = userRepository.save(user);

        // Audit log: user deleted (soft delete)
        auditService.logAction(
                null, // Actor would typically come from security context
                "user.deleted",
                "User",
                savedUser.getId(),
                dataBefore,
                buildUserAuditData(savedUser)
        );
    }

    private Map<String, Object> buildUserAuditData(User user) {
        Map<String, Object> data = new HashMap<>();
        data.put("userId", user.getId().toString());
        data.put("email", user.getEmail());
        data.put("fullName", user.getFullName());
        data.put("role", user.getRole().toString());
        data.put("status", user.getStatus().toString());
        if (user.getEmployeeType() != null) {
            data.put("employeeType", user.getEmployeeType().toString());
        }
        data.put("merchantId", user.getMerchant().getId().toString());
        return data;
    }
}
