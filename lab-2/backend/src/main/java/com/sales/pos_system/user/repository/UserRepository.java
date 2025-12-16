package com.sales.pos_system.user.repository;

import com.sales.pos_system.common.enums.UserRole;
import com.sales.pos_system.user.entity.User;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    @EntityGraph(attributePaths = {"merchant"})
    List<User> findByMerchantId(UUID merchantId);

    Page<User> findAllUsersByMerchantId(UUID merchantId, Pageable pageable);

    // Exclude specific role (used to hide ADMINs from employee management)
    Page<User> findByMerchantIdAndRoleNot(UUID merchantId, UserRole role, Pageable pageable);

    // Exclude multiple roles
    Page<User> findByMerchantIdAndRoleNotIn(UUID merchantId, List<UserRole> roles, Pageable pageable);

    // Include only specific roles
    List<User> findByMerchantIdAndRoleIn(UUID merchantId, List<UserRole> roles);

    Page<User> findByMerchantIdAndRoleIn(UUID merchantId, List<UserRole> roles, Pageable pageable);

    List<User> findByMerchantIdAndRole(UUID merchantId, UserRole role);
}
