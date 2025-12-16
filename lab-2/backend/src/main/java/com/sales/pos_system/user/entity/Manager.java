package com.sales.pos_system.user.entity;

import com.sales.pos_system.merchant.entity.Merchant;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

/**
 * Manager entity - stores manager-specific data.
 * Uses shared UUID with User entity (same id).
 *
 * A Manager belongs to one merchant and can supervise employees in that merchant.
 * A Manager can be supervised by one or more Admins.
 */
@Entity
@Table(name = "managers")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Manager {

    @Id
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY)
    @MapsId
    @JoinColumn(name = "id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "merchant_id", nullable = false)
    private Merchant merchant;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    /**
     * Employees this manager supervises.
     * Only employees from the same merchant.
     */
    @ManyToMany
    @JoinTable(
        name = "employee_managers",
        joinColumns = @JoinColumn(name = "manager_id"),
        inverseJoinColumns = @JoinColumn(name = "employee_id")
    )
    @Builder.Default
    private Set<Employee> subordinates = new HashSet<>();

    /**
     * Admins who supervise this manager.
     * Can be from different merchants (cross-merchant supervision).
     */
    @ManyToMany(mappedBy = "supervisedManagers")
    @Builder.Default
    private Set<Admin> supervisors = new HashSet<>();
}
