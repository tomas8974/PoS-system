package com.sales.pos_system.user.service;

import com.sales.pos_system.user.dto.UserCreateRequest;
import com.sales.pos_system.user.dto.UserResponse;
import com.sales.pos_system.user.dto.UserUpdateRequest;

import java.util.List;
import java.util.UUID;

public interface UserService {

    UserResponse createUser(UserCreateRequest request);

    UserResponse getUserById(UUID id);

    UserResponse getUserByEmail(String email);

    List<UserResponse> getUsersByMerchant(UUID merchantId);

    UserResponse updateUser(UUID id, UserUpdateRequest request);

    void deleteUser(UUID id);
}
