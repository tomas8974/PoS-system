package com.sales.pos_system.config;

import com.sales.pos_system.common.enums.UserRole;

import java.util.UUID;

public record JwtUserPrincipal(
        UUID userId,
        String email,
        UserRole role,
        UUID merchantId
) {
}
