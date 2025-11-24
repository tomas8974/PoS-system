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
}
