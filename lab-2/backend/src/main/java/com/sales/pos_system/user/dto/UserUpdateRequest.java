package com.sales.pos_system.user.dto;

import com.sales.pos_system.common.enums.EmployeeType;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class UserUpdateRequest {
    private String fullName;
    private String email;
    private EmployeeType employeeType;
}
