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
 * Admin entity - stores admin-specific data.
 * Uses shared UUID with User entity (same id).
 *
 * An Admin can supervise managers across multiple merchants.
 * Admin's accessible merchants are managed via admin_merchants junction table.
 *
 * Note: Super Admin is determined by username='root' in the User entity,
 * not by a separate flag in this table.
 */
@Entity
@Table(name = "admins")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Admin {

    @Id
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY)
    @MapsId
    @JoinColumn(name = "id")
    private User user;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    /**
     * Managers this admin supervises.
     * Can be from different merchants (cross-merchant supervision).
     */
    @ManyToMany
    @JoinTable(
        name = "manager_admins",
        joinColumns = @JoinColumn(name = "admin_id"),
        inverseJoinColumns = @JoinColumn(name = "manager_id")
    )
    @Builder.Default
    private Set<Manager> supervisedManagers = new HashSet<>();

    /**
     * Merchants this admin can access.
     * Super admin (root) can access all merchants regardless of this collection.
     */
    @ManyToMany
    @JoinTable(
        name = "admin_merchants",
        joinColumns = @JoinColumn(name = "admin_id"),
        inverseJoinColumns = @JoinColumn(name = "merchant_id")
    )
    @Builder.Default
    private Set<Merchant> accessibleMerchants = new HashSet<>();
}
