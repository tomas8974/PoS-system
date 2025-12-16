package com.sales.pos_system.auth.dto;

import com.sales.pos_system.common.enums.EmployeeType;
import com.sales.pos_system.common.enums.UserRole;
import lombok.Builder;
import lombok.Data;

import java.util.UUID;

@Data
@Builder
public class LoginResponse {
    private UUID id;
    private UUID merchantId;
    private String email;
    private String username;      // NEW: username for display/login
    private String fullName;
    private UserRole role;
    private EmployeeType employeeType;
    private boolean isSuperAdmin; // NEW: true if username='root'
    private String accessToken;
    private String refreshToken;
    private String message;
}
