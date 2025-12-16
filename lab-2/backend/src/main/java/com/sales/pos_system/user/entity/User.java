package com.sales.pos_system.user.entity;

import com.sales.pos_system.common.entity.BaseEntity;
import com.sales.pos_system.common.enums.EmployeeType;
import com.sales.pos_system.common.enums.UserRole;
import com.sales.pos_system.common.enums.UserStatus;
import com.sales.pos_system.merchant.entity.Merchant;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User extends BaseEntity {

    // ==========================================
    // NEW FIELDS for schema refactoring
    // ==========================================

    /**
     * Username for login. Unique identifier.
     * Super admin is determined by username = 'root'.
     */
    @Column(unique = true)
    private String username;

    /**
     * Phone number (optional).
     */
    @Column(name = "phone_number")
    private String phoneNumber;

    /**
     * Reference to role-specific table (same as id for shared UUID pattern).
     */
    @Column(name = "role_id")
    private UUID roleId;

    // ==========================================
    // Role-specific entity relationships
    // ==========================================

    @OneToOne(mappedBy = "user", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private Employee employee;

    @OneToOne(mappedBy = "user", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private Manager manager;

    @OneToOne(mappedBy = "user", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private Admin admin;

    // ==========================================
    // LEGACY FIELDS - kept for backwards compatibility
    // These will be deprecated once migration is complete
    // ==========================================

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "merchant_id")
    private Merchant merchant;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(name = "full_name")
    private String fullName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private UserRole role;

    @Enumerated(EnumType.STRING)
    @Column(name = "employee_type")
    private EmployeeType employeeType;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(name = "hire_date")
    private LocalDateTime hireDate;

    private BigDecimal salary;

    @Enumerated(EnumType.STRING)
    @Column
    @Builder.Default
    private UserStatus status = UserStatus.ACTIVE;

    /**
     * Returns true if this user can manage other ADMIN accounts.
     * Only the 'root' user (super admin) can manage other admins.
     */
    public boolean canManageAdmins() {
        return isSuperAdmin();
    }

    /**
     * Returns true if this user is the super admin.
     * Super admin is determined by username = 'root'.
     */
    public boolean isSuperAdmin() {
        return "root".equals(username);
    }

    /**
     * Gets the role-specific entity for this user.
     * Returns Employee, Manager, or Admin based on role.
     */
    public Object getRoleEntity() {
        if (role == null) return null;
        return switch (role) {
            case EMPLOYEE -> employee;
            case MANAGER -> manager;
            case ADMIN -> admin;
            default -> null;
        };
    }

    /**
     * Gets the merchant for this user from the appropriate role-specific entity.
     * For backwards compatibility, falls back to the legacy merchant field.
     */
    public Merchant getEffectiveMerchant() {
        if (role == null) return merchant;
        return switch (role) {
            case EMPLOYEE -> employee != null ? employee.getMerchant() : merchant;
            case MANAGER -> manager != null ? manager.getMerchant() : merchant;
            case ADMIN -> merchant; // Admins don't have a single merchant
            default -> merchant;
        };
    }

    /**
     * Gets the status for this user from the appropriate role-specific entity.
     * For backwards compatibility, falls back to the legacy status field.
     */
    public UserStatus getEffectiveStatus() {
        if (role == UserRole.EMPLOYEE && employee != null) {
            return employee.getStatus();
        }
        return status != null ? status : UserStatus.ACTIVE;
    }

    /**
     * This user's supervisors (managers/admins who oversee this user).
     * - EMPLOYEE can have MANAGER or ADMIN as supervisors
     * - MANAGER can have ADMIN as supervisors
     */
    @ManyToMany
    @JoinTable(
        name = "employee_managers",
        joinColumns = @JoinColumn(name = "employee_id"),
        inverseJoinColumns = @JoinColumn(name = "manager_id")
    )
    @Builder.Default
    private Set<User> managers = new HashSet<>();

    /**
     * Users this person supervises (subordinates).
     * - ADMIN can supervise MANAGERS and EMPLOYEES
     * - MANAGER can supervise EMPLOYEES only
     */
    @ManyToMany(mappedBy = "managers")
    @Builder.Default
    private Set<User> subordinates = new HashSet<>();
}
