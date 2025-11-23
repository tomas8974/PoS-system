package com.sales.pos_system.user.service;

import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.user.dto.UserCreateRequest;
import com.sales.pos_system.user.dto.UserResponse;
import com.sales.pos_system.user.dto.UserUpdateRequest;
import com.sales.pos_system.user.entity.User;
import com.sales.pos_system.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;

    @Override
    public UserResponse createUser(UserCreateRequest request) {
        // TODO: Implement user creation with password hashing
        // TODO: Validate merchant exists
        // TODO: Map request to entity, save, and return response
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    @Transactional(readOnly = true)
    public UserResponse getUserById(UUID id) {
        User user = userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User", id));
        return mapToResponse(user);
    }

    @Override
    @Transactional(readOnly = true)
    public UserResponse getUserByEmail(String email) {
        User user = userRepository.findByEmail(email)
            .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));
        return mapToResponse(user);
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserResponse> getUsersByMerchant(UUID merchantId) {
        return userRepository.findByMerchantId(merchantId).stream()
            .map(this::mapToResponse)
            .toList();
    }

    @Override
    public UserResponse updateUser(UUID id, UserUpdateRequest request) {
        // TODO: Implement user update
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public void deleteUser(UUID id) {
        // TODO: Implement soft delete or status change
        throw new UnsupportedOperationException("Not yet implemented");
    }

    private UserResponse mapToResponse(User user) {
        // TODO: Use MapStruct or manual mapping
        return UserResponse.builder()
            .id(user.getId())
            .email(user.getEmail())
            .fullName(user.getFullName())
            .role(user.getRole())
            .status(user.getStatus())
            .build();
    }
}
