package com.sales.pos_system.user.service;

import com.sales.pos_system.user.dto.UserCreateRequest;
import com.sales.pos_system.user.entity.User;
import com.sales.pos_system.user.dto.UserUpdateRequest;

import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface UserService {

    User createUser(UserCreateRequest request);

    User getUserById(UUID id);

    User getUserByEmail(String email);

    List<User> getUsersByMerchant(UUID merchantId);

    Page<User> findAllUsersByMerchant(UUID merchantId, Pageable pageable);

    User updateUser(UUID id, UserUpdateRequest request);

    void deleteUser(UUID id);
}
