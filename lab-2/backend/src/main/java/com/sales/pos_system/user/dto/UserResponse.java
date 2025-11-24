package com.sales.pos_system.user.dto;

import com.sales.pos_system.common.enums.EmployeeType;
import com.sales.pos_system.common.enums.UserRole;
import com.sales.pos_system.common.enums.UserStatus;
import lombok.Builder;
import lombok.Data;

import java.util.UUID;

@Data
@Builder
public class UserResponse {
    private UUID id;
    private String email;
    private String fullName;
    private UserRole role;
    private EmployeeType employeeType;
    private UserStatus status;
}
