package com.sales.pos_system.user.dto;

import com.sales.pos_system.common.enums.EmployeeType;
import com.sales.pos_system.common.enums.UserRole;
import com.sales.pos_system.common.enums.UserStatus;
import lombok.Builder;
import lombok.Data;

import java.util.List;
import java.util.UUID;

@Data
@Builder
public class UserResponse {
    private UUID id;
    private UUID merchantId;
    private String email;
    private String fullName;
    private UserRole role;  // SUPER_ADMIN, ADMIN, MANAGER, or EMPLOYEE
    private EmployeeType employeeType;
    private UserStatus status;

    // Manager info (populated when requested)
    private List<ManagerInfo> managers;

    @Data
    @Builder
    public static class ManagerInfo {
        private UUID id;
        private String fullName;
        private UserRole role;
    }
}
