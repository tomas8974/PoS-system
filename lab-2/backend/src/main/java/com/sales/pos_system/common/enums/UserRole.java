package com.sales.pos_system.common.enums;

public enum UserRole {
    SUPER_ADMIN,  // Can manage all users including ADMINs
    ADMIN,        // Can manage MANAGER and EMPLOYEE
    MANAGER,      // Can manage EMPLOYEE only
    EMPLOYEE,     // Cannot manage anyone
}
