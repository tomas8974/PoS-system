package com.sales.pos_system.auth.dto;

import com.sales.pos_system.common.enums.UserRole;
import lombok.Builder;
import lombok.Data;

import java.util.UUID;

@Data
@Builder
public class LoginResponse {
    private UUID id;
    private String email;
    private String fullName;
    private UserRole role;
    private String message;
}
