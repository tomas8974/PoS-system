package com.sales.pos_system.user.controller;

import com.sales.pos_system.common.enums.UserRole;
import com.sales.pos_system.user.dto.UserCreateRequest;
import com.sales.pos_system.user.dto.UserResponse;
import com.sales.pos_system.user.dto.UserUpdateRequest;
import com.sales.pos_system.user.entity.User;
import com.sales.pos_system.user.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import com.sales.pos_system.config.JwtUserPrincipal;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<UserResponse> createUser(@Valid @RequestBody UserCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(mapToResponse(userService.createUser(request)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<UserResponse> getUserById(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "false") boolean includeManagers) {
        User user = userService.getUserById(id);
        UserResponse response = includeManagers ? mapToResponseWithManagers(user) : mapToResponse(user);
        return ResponseEntity.ok(response);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<List<UserResponse>> getUsersByMerchant(@RequestParam UUID merchantId) {
        // Get authenticated user to apply role-based filtering
        User requestingUser = getCurrentUser();
        List<User> users = userService.getUsersByMerchant(merchantId, requestingUser);
        List<UserResponse> responses = users.stream()
                .map(this::mapToResponse)
                .toList();
        return ResponseEntity.ok(responses);
    }

    @GetMapping("/paged")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<Page<UserResponse>> findAllUsersByMerchant(
            @RequestParam UUID merchantId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "fullName") String sortBy,
            @RequestParam(defaultValue = "true") boolean ascending
    ) {
        Sort sort = ascending ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);
        // Get authenticated user to apply role-based filtering
        User requestingUser = getCurrentUser();
        Page<User> users = userService.findAllUsersByMerchant(merchantId, requestingUser, pageable);
        Page<UserResponse> responses = users.map(this::mapToResponse);
        return ResponseEntity.ok(responses);
    }

    /**
     * Get the currently authenticated user from SecurityContext.
     */
    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof JwtUserPrincipal principal) {
            return userService.getUserByEmail(principal.email());
        }
        throw new RuntimeException("No authenticated user found");
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<UserResponse> updateUser(
            @PathVariable UUID id,
            @Valid @RequestBody UserUpdateRequest request) {
        return ResponseEntity.ok(mapToResponse(userService.updateUser(id, request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
    public ResponseEntity<Void> deleteUser(@PathVariable UUID id) {
        userService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }

    // ==================== Manager-Employee Relationship Endpoints ====================

    /**
     * Assign a manager to supervise an employee.
     * - SUPER_ADMIN can supervise ADMIN, MANAGERS and EMPLOYEES
     * - ADMIN can supervise MANAGERS and EMPLOYEES
     * - MANAGER can supervise EMPLOYEES only
     */
    @PostMapping("/{employeeId}/managers/{managerId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
    public ResponseEntity<Void> assignManager(
            @PathVariable UUID employeeId,
            @PathVariable UUID managerId) {
        userService.assignManager(employeeId, managerId);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    /**
     * Remove a manager-employee relationship.
     */
    @DeleteMapping("/{employeeId}/managers/{managerId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN')")
    public ResponseEntity<Void> removeManager(
            @PathVariable UUID employeeId,
            @PathVariable UUID managerId) {
        userService.removeManager(employeeId, managerId);
        return ResponseEntity.noContent().build();
    }

    /**
     * Get all managers/supervisors for a user.
     */
    @GetMapping("/{userId}/managers")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<UserResponse>> getManagers(@PathVariable UUID userId) {
        List<User> managers = userService.getManagers(userId);
        List<UserResponse> responses = managers.stream()
                .map(this::mapToResponse)
                .toList();
        return ResponseEntity.ok(responses);
    }

    /**
     * Get all subordinates for a manager/admin.
     */
    @GetMapping("/{managerId}/subordinates")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<List<UserResponse>> getSubordinates(@PathVariable UUID managerId) {
        List<User> subordinates = userService.getSubordinates(managerId);
        List<UserResponse> responses = subordinates.stream()
                .map(this::mapToResponse)
                .toList();
        return ResponseEntity.ok(responses);
    }

    // ==================== Mappers ====================

    private UserResponse mapToResponse(User user) {
        // Get employee type from role-specific entity or legacy field
        var employeeType = getEmployeeType(user);

        // Get merchant ID from role-specific entity or legacy field
        UUID merchantId = user.getEffectiveMerchant() != null
                ? user.getEffectiveMerchant().getId()
                : (user.getMerchant() != null ? user.getMerchant().getId() : null);

        return UserResponse.builder()
                .id(user.getId())
                .merchantId(merchantId)
                .email(user.getEmail())
                .username(user.getUsername())
                .phoneNumber(user.getPhoneNumber())
                .fullName(user.getFullName())
                .role(user.getRole())
                .employeeType(employeeType)
                .status(user.getEffectiveStatus())
                .isSuperAdmin(user.isSuperAdmin())
                .isOwner(user.getManager() != null ? user.getManager().getIsOwner() : null)
                .build();
    }

    private UserResponse mapToResponseWithManagers(User user) {
        List<User> managers = userService.getManagers(user.getId());
        List<UserResponse.ManagerInfo> managerInfos = managers.stream()
                .map(m -> UserResponse.ManagerInfo.builder()
                        .id(m.getId())
                        .fullName(m.getFullName())
                        .role(m.getRole())
                        .build())
                .toList();

        // Get employee type from role-specific entity or legacy field
        var employeeType = getEmployeeType(user);

        // Get merchant ID from role-specific entity or legacy field
        UUID merchantId = user.getEffectiveMerchant() != null
                ? user.getEffectiveMerchant().getId()
                : (user.getMerchant() != null ? user.getMerchant().getId() : null);

        return UserResponse.builder()
                .id(user.getId())
                .merchantId(merchantId)
                .email(user.getEmail())
                .username(user.getUsername())
                .phoneNumber(user.getPhoneNumber())
                .fullName(user.getFullName())
                .role(user.getRole())
                .employeeType(employeeType)
                .status(user.getEffectiveStatus())
                .isSuperAdmin(user.isSuperAdmin())
                .isOwner(user.getManager() != null ? user.getManager().getIsOwner() : null)
                .managers(managerInfos)
                .build();
    }

    /**
     * Get employee type from role-specific entity or legacy field.
     */
    private com.sales.pos_system.common.enums.EmployeeType getEmployeeType(User user) {
        if (user.getRole() == UserRole.ADMIN || user.isSuperAdmin()) {
            return null;
        }
        // Try to get from Employee entity first
        if (user.getEmployee() != null) {
            return user.getEmployee().getServiceRole();
        }
        // Fall back to legacy field
        return user.getEmployeeType();
    }
}
