package com.sales.pos_system.user.service;

import com.sales.pos_system.audit.service.AuditService;
import com.sales.pos_system.common.enums.UserRole;
import com.sales.pos_system.common.enums.UserStatus;
import com.sales.pos_system.common.exception.BusinessException;
import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.merchant.repository.MerchantRepository;
import com.sales.pos_system.user.dto.UserCreateRequest;
import com.sales.pos_system.user.dto.UserUpdateRequest;
import com.sales.pos_system.user.entity.EmployeeManager;
import com.sales.pos_system.user.entity.User;
import com.sales.pos_system.user.repository.EmployeeManagerRepository;
import com.sales.pos_system.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final MerchantRepository merchantRepository;
    private final EmployeeManagerRepository employeeManagerRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    @Override
    public User createUser(UserCreateRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BusinessException("User with email " + request.getEmail() + " already exists");
        }

        var merchant = merchantRepository.findById(request.getMerchantId())
                .orElseThrow(() -> new ResourceNotFoundException("Merchant", request.getMerchantId()));

        var user = User.builder()
                .merchant(merchant)
                .email(request.getEmail())
                .username(request.getFullName())
                .fullName(request.getFullName())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .role(request.getRole())
                .employeeType(request.getEmployeeType())
                .status(UserStatus.ACTIVE)
                .build();

        var savedUser = userRepository.save(user);

        // Audit log: user created
        auditService.logAction(
                null, // No actor for system registration
                "user.created",
                "User",
                savedUser.getId(),
                null,
                buildUserAuditData(savedUser)
        );

        return savedUser;
    }

    @Override
    @Transactional(readOnly = true)
    public User getUserById(UUID id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", id));
        return user;
    }

    @Override
    @Transactional(readOnly = true)
    public User getUserByEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));
        return user;
    }

    @Override
    @Transactional(readOnly = true)
    public List<User> getUsersByMerchant(UUID merchantId) {
        // Default: exclude ADMIN and SUPER_ADMIN users (backwards compatibility)
        return userRepository.findByMerchantId(merchantId).stream()
                .filter(user -> user.getRole() != UserRole.ADMIN && user.getRole() != UserRole.SUPER_ADMIN)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<User> getUsersByMerchant(UUID merchantId, User requestingUser) {
        List<User> allUsers = userRepository.findByMerchantId(merchantId);

        // Filter based on requesting user's role
        return allUsers.stream()
                .filter(user -> canViewUser(requestingUser, user))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public Page<User> findAllUsersByMerchant(UUID merchantId, Pageable pageable) {
        // Default: exclude ADMIN and SUPER_ADMIN users
        return userRepository.findByMerchantIdAndRoleNotIn(merchantId,
                List.of(UserRole.ADMIN, UserRole.SUPER_ADMIN), pageable);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<User> findAllUsersByMerchant(UUID merchantId, User requestingUser, Pageable pageable) {
        // Get roles that the requesting user can view
        List<UserRole> viewableRoles = getViewableRoles(requestingUser);
        return userRepository.findByMerchantIdAndRoleIn(merchantId, viewableRoles, pageable);
    }

    /**
     * Determines if requester can view the target user based on role hierarchy.
     * - Super admin (root) can see everyone
     * - ADMIN can see MANAGER and EMPLOYEE only
     * - MANAGER can see EMPLOYEE only
     * - EMPLOYEE can see other EMPLOYEEs and MANAGERs (for staff selection in bookings)
     */
    private boolean canViewUser(User requester, User target) {
        UserRole requesterRole = requester.getRole();
        UserRole targetRole = target.getRole();

        // Super admin (root) can see everyone
        if (requester.isSuperAdmin()) return true;

        // ADMIN can see MANAGER and EMPLOYEE only
        if (requesterRole == UserRole.ADMIN) {
            return targetRole == UserRole.MANAGER || targetRole == UserRole.EMPLOYEE;
        }

        // MANAGER can see EMPLOYEE only
        if (requesterRole == UserRole.MANAGER) {
            return targetRole == UserRole.EMPLOYEE;
        }

        // EMPLOYEE can see other EMPLOYEEs and MANAGERs (for staff selection)
        if (requesterRole == UserRole.EMPLOYEE) {
            return targetRole == UserRole.EMPLOYEE || targetRole == UserRole.MANAGER;
        }

        return false;
    }

    /**
     * Returns the list of roles that the requesting user can view.
     */
    private List<UserRole> getViewableRoles(User requester) {
        UserRole requesterRole = requester.getRole();

        if (requesterRole == UserRole.SUPER_ADMIN) {
            return List.of(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE);
        }

        if (requesterRole == UserRole.ADMIN) {
            return List.of(UserRole.MANAGER, UserRole.EMPLOYEE);
        }

        if (requesterRole == UserRole.MANAGER) {
            return List.of(UserRole.EMPLOYEE);
        }

        // EMPLOYEE can see other EMPLOYEEs and MANAGERs (for staff selection)
        if (requesterRole == UserRole.EMPLOYEE) {
            return List.of(UserRole.EMPLOYEE, UserRole.MANAGER);
        }

        return List.of();
    }

    @Override
    public User updateUser(UUID id, UserUpdateRequest request) {
        var user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", id));

        Map<String, Object> dataBefore = buildUserAuditData(user);

        if (StringUtils.hasText(request.getFullName())) {
            user.setFullName(request.getFullName());
        }

        if (StringUtils.hasText(request.getEmail())) {
            if (!request.getEmail().equals(user.getEmail()) && userRepository.existsByEmail(request.getEmail())) {
                throw new BusinessException("User with email " + request.getEmail() + " already exists");
            }
            user.setEmail(request.getEmail());
        }

        if (request.getEmployeeType() != null) {
            user.setEmployeeType(request.getEmployeeType());
        }

        var updatedUser = userRepository.save(user);

        // Audit log: user updated
        auditService.logAction(
                null, // Actor would typically come from security context
                "user.updated",
                "User",
                updatedUser.getId(),
                dataBefore,
                buildUserAuditData(updatedUser)
        );

        return updatedUser;
    }

    @Override
    public void deleteUser(UUID id) {
        var user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", id));

        Map<String, Object> dataBefore = buildUserAuditData(user);

        user.setStatus(UserStatus.TERMINATED);
        var savedUser = userRepository.save(user);

        // Audit log: user deleted (soft delete)
        auditService.logAction(
                null, // Actor would typically come from security context
                "user.deleted",
                "User",
                savedUser.getId(),
                dataBefore,
                buildUserAuditData(savedUser)
        );
    }

    private Map<String, Object> buildUserAuditData(User user) {
        Map<String, Object> data = new HashMap<>();
        data.put("userId", user.getId().toString());
        data.put("email", user.getEmail());
        data.put("fullName", user.getFullName());
        data.put("role", user.getRole().toString());
        data.put("status", user.getStatus().toString());
        if (user.getEmployeeType() != null) {
            data.put("employeeType", user.getEmployeeType().toString());
        }
        data.put("merchantId", user.getMerchant().getId().toString());
        return data;
    }

    // ==================== Manager-Employee Relationship Methods ====================

    @Override
    public void assignManager(UUID employeeId, UUID managerId) {
        if (employeeId.equals(managerId)) {
            throw new BusinessException("A user cannot be their own manager");
        }

        User employee = userRepository.findById(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Employee", employeeId));

        User manager = userRepository.findById(managerId)
                .orElseThrow(() -> new ResourceNotFoundException("Manager", managerId));

        // Validate role hierarchy
        validateManagerAssignment(employee, manager);

        // Check if relationship already exists
        if (employeeManagerRepository.existsByEmployeeIdAndManagerId(employeeId, managerId)) {
            throw new BusinessException("This manager relationship already exists");
        }

        // Ensure both users belong to the same merchant
        if (!employee.getMerchant().getId().equals(manager.getMerchant().getId())) {
            throw new BusinessException("Manager and employee must belong to the same merchant");
        }

        EmployeeManager relationship = EmployeeManager.builder()
                .employee(employee)
                .manager(manager)
                .build();

        employeeManagerRepository.save(relationship);

        // Audit log
        Map<String, Object> auditData = new HashMap<>();
        auditData.put("employeeId", employeeId.toString());
        auditData.put("employeeName", employee.getFullName());
        auditData.put("managerId", managerId.toString());
        auditData.put("managerName", manager.getFullName());

        auditService.logAction(
                null,
                "manager.assigned",
                "EmployeeManager",
                relationship.getId(),
                null,
                auditData
        );
    }

    @Override
    public void removeManager(UUID employeeId, UUID managerId) {
        if (!employeeManagerRepository.existsByEmployeeIdAndManagerId(employeeId, managerId)) {
            throw new ResourceNotFoundException("Manager relationship not found");
        }

        employeeManagerRepository.deleteByEmployeeIdAndManagerId(employeeId, managerId);

        // Audit log
        Map<String, Object> auditData = new HashMap<>();
        auditData.put("employeeId", employeeId.toString());
        auditData.put("managerId", managerId.toString());

        auditService.logAction(
                null,
                "manager.removed",
                "EmployeeManager",
                null,
                auditData,
                null
        );
    }

    @Override
    @Transactional(readOnly = true)
    public List<User> getManagers(UUID userId) {
        // Verify user exists
        if (!userRepository.existsById(userId)) {
            throw new ResourceNotFoundException("User", userId);
        }

        List<UUID> managerIds = employeeManagerRepository.findManagerIdsByEmployeeId(userId);
        return userRepository.findAllById(managerIds);
    }

    @Override
    @Transactional(readOnly = true)
    public List<User> getSubordinates(UUID managerId) {
        // Verify manager exists
        if (!userRepository.existsById(managerId)) {
            throw new ResourceNotFoundException("User", managerId);
        }

        List<UUID> subordinateIds = employeeManagerRepository.findSubordinateIdsByManagerId(managerId);
        return userRepository.findAllById(subordinateIds);
    }

    /**
     * Validates that the manager assignment follows role hierarchy:
     * - SUPER_ADMIN can supervise ADMINs, MANAGERS and EMPLOYEES
     * - ADMIN can supervise MANAGERS and EMPLOYEES only
     * - MANAGER can supervise EMPLOYEES only
     * - EMPLOYEE cannot supervise anyone
     */
    private void validateManagerAssignment(User employee, User manager) {
        UserRole managerRole = manager.getRole();
        UserRole employeeRole = employee.getRole();

        // EMPLOYEE role cannot be a manager
        if (managerRole == UserRole.EMPLOYEE) {
            throw new BusinessException("An EMPLOYEE cannot be assigned as a manager");
        }

        // MANAGER can only supervise EMPLOYEES
        if (managerRole == UserRole.MANAGER && employeeRole != UserRole.EMPLOYEE) {
            throw new BusinessException("A MANAGER can only supervise EMPLOYEES, not " + employeeRole);
        }

        // ADMIN can only supervise MANAGERS and EMPLOYEES
        if (managerRole == UserRole.ADMIN) {
            if (employeeRole == UserRole.ADMIN || employeeRole == UserRole.SUPER_ADMIN) {
                throw new BusinessException("An ADMIN can only supervise MANAGERS and EMPLOYEES, not " + employeeRole);
            }
        }

        // Only SUPER_ADMIN can supervise ADMIN users
        if (employeeRole == UserRole.ADMIN && managerRole != UserRole.SUPER_ADMIN) {
            throw new BusinessException("Only a SUPER_ADMIN can supervise an ADMIN");
        }

        // No one can supervise SUPER_ADMIN
        if (employeeRole == UserRole.SUPER_ADMIN) {
            throw new BusinessException("A SUPER_ADMIN cannot have a supervisor");
        }
    }
}
