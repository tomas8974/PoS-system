package com.sales.pos_system.user.repository;

import com.sales.pos_system.common.enums.UserRole;
import com.sales.pos_system.user.entity.User;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {

    @EntityGraph(attributePaths = {"merchant", "employee", "employee.merchant", "manager", "manager.merchant", "admin"})
    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    // ==========================================
    // NEW METHODS for schema refactoring
    // ==========================================

    /**
     * Find user by username.
     */
    @EntityGraph(attributePaths = {"merchant", "employee", "employee.merchant", "manager", "manager.merchant", "admin"})
    Optional<User> findByUsername(String username);

    /**
     * Check if username exists.
     */
    boolean existsByUsername(String username);

    /**
     * Find user by email OR username (for flexible login).
     * Allows users to log in with either their email or username.
     */
    @EntityGraph(attributePaths = {"merchant", "employee", "employee.merchant", "manager", "manager.merchant", "admin"})
    @Query("SELECT u FROM User u WHERE u.email = :identifier OR u.username = :identifier")
    Optional<User> findByEmailOrUsername(@Param("identifier") String identifier);

    /**
     * Find the super admin (root user).
     */
    @Query("SELECT u FROM User u WHERE u.username = 'root'")
    Optional<User> findSuperAdmin();

    @EntityGraph(attributePaths = {"merchant", "employee", "employee.merchant", "manager", "manager.merchant", "admin"})
    List<User> findByMerchantId(UUID merchantId);

    @EntityGraph(attributePaths = {"merchant", "employee", "employee.merchant", "manager", "manager.merchant", "admin"})
    Page<User> findAllUsersByMerchantId(UUID merchantId, Pageable pageable);

    // Exclude specific role (used to hide ADMINs from employee management)
    @EntityGraph(attributePaths = {"merchant", "employee", "employee.merchant", "manager", "manager.merchant", "admin"})
    Page<User> findByMerchantIdAndRoleNot(UUID merchantId, UserRole role, Pageable pageable);

    // Exclude multiple roles
    @EntityGraph(attributePaths = {"merchant", "employee", "employee.merchant", "manager", "manager.merchant", "admin"})
    Page<User> findByMerchantIdAndRoleNotIn(UUID merchantId, List<UserRole> roles, Pageable pageable);

    // Include only specific roles
    @EntityGraph(attributePaths = {"merchant", "employee", "employee.merchant", "manager", "manager.merchant", "admin"})
    List<User> findByMerchantIdAndRoleIn(UUID merchantId, List<UserRole> roles);

    @EntityGraph(attributePaths = {"merchant", "employee", "employee.merchant", "manager", "manager.merchant", "admin"})
    Page<User> findByMerchantIdAndRoleIn(UUID merchantId, List<UserRole> roles, Pageable pageable);

    @EntityGraph(attributePaths = {"merchant", "employee", "employee.merchant", "manager", "manager.merchant", "admin"})
    List<User> findByMerchantIdAndRole(UUID merchantId, UserRole role);
}
