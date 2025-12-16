package com.sales.pos_system.common.enums;

/**
 * User roles in the system.
 *
 * Note: After schema refactoring, SUPER_ADMIN is determined by username='root',
 * not by this role value. The SUPER_ADMIN enum is kept for backwards compatibility
 * but should not be used for new users.
 */
public enum UserRole {
    /**
     * @deprecated Super admin is now determined by username='root'.
     * After migration, all super admins have role=ADMIN with username='root'.
     * Kept for backwards compatibility with existing code.
     */
    @Deprecated
    SUPER_ADMIN,

    ADMIN,        // Can manage MANAGER and EMPLOYEE. Access to merchants via admin_merchants.
    MANAGER,      // Can manage EMPLOYEE only. Belongs to one merchant.
    EMPLOYEE,     // Cannot manage anyone. Belongs to one merchant.
}
