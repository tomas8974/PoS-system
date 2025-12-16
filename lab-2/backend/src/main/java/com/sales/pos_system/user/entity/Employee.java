package com.sales.pos_system.user.entity;

import com.sales.pos_system.common.enums.EmployeeType;
import com.sales.pos_system.common.enums.UserStatus;
import com.sales.pos_system.merchant.entity.Merchant;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

/**
 * Employee entity - stores employee-specific data.
 * Uses shared UUID with User entity (same id).
 */
@Entity
@Table(name = "employees")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Employee {

    @Id
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY)
    @MapsId
    @JoinColumn(name = "id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "merchant_id", nullable = false)
    private Merchant merchant;

    @Enumerated(EnumType.STRING)
    @Column(name = "service_role")
    private EmployeeType serviceRole;

    @Column(name = "hire_date")
    private LocalDateTime hireDate;

    private BigDecimal salary;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private UserStatus status = UserStatus.ACTIVE;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    /**
     * Managers who supervise this employee.
     * Only managers from the same merchant can supervise this employee.
     */
    @ManyToMany(mappedBy = "subordinates")
    @Builder.Default
    private Set<Manager> supervisors = new HashSet<>();
}
