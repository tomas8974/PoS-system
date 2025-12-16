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

    /**
     * Get users by merchant filtered by what the requesting user can see.
     * - SUPER_ADMIN sees everyone
     * - ADMIN sees MANAGER and EMPLOYEE only
     * - MANAGER sees EMPLOYEE only
     */
    List<User> getUsersByMerchant(UUID merchantId, User requestingUser);

    Page<User> findAllUsersByMerchant(UUID merchantId, Pageable pageable);

    /**
     * Get paginated users by merchant filtered by what the requesting user can see.
     */
    Page<User> findAllUsersByMerchant(UUID merchantId, User requestingUser, Pageable pageable);

    User updateUser(UUID id, UserUpdateRequest request);

    void deleteUser(UUID id);

    // ==================== Manager-Employee Relationship Methods ====================

    /**
     * Assign a manager/admin to supervise an employee/manager.
     * Rules:
     * - ADMIN can supervise MANAGERS and EMPLOYEES
     * - MANAGER can supervise EMPLOYEES only
     */
    void assignManager(UUID employeeId, UUID managerId);

    /**
     * Remove a manager-employee relationship.
     */
    void removeManager(UUID employeeId, UUID managerId);

    /**
     * Get all managers/supervisors for a user.
     */
    List<User> getManagers(UUID userId);

    /**
     * Get all subordinates for a manager/admin.
     */
    List<User> getSubordinates(UUID managerId);
}
