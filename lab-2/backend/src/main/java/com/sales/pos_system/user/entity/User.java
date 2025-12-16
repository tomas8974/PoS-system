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

@Entity
@Table(name = "users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "merchant_id", nullable = false)
    private Merchant merchant;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(name = "full_name", nullable = false)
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
    @Column(nullable = false)
    @Builder.Default
    private UserStatus status = UserStatus.ACTIVE;

    /**
     * Super-admin flag: true = can manage other ADMINs, false = can only manage MANAGER/EMPLOYEE.
     * Only applicable when role = ADMIN.
     */
    @Column(name = "is_super_admin", nullable = false)
    @Builder.Default
    private Boolean isSuperAdmin = false;

    /**
     * Returns true if this user can manage other ADMIN accounts.
     * Only super-admins with ADMIN role can manage other admins.
     */
    public boolean canManageAdmins() {
        return role == UserRole.ADMIN && Boolean.TRUE.equals(isSuperAdmin);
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
