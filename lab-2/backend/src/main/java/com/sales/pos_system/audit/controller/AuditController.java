package com.sales.pos_system.audit.controller;

import com.sales.pos_system.audit.dto.ActionLogResponse;
import com.sales.pos_system.audit.service.AuditService;
import com.sales.pos_system.config.JwtUserPrincipal;
import com.sales.pos_system.merchant.repository.AdminMerchantRepository;
import com.sales.pos_system.user.entity.User;
import com.sales.pos_system.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/audit")
@RequiredArgsConstructor
public class AuditController {

    private final AuditService auditService;
    private final UserRepository userRepository;
    private final AdminMerchantRepository adminMerchantRepository;

    /**
     * Get action logs for a merchant (paginated)
     * Access: ADMIN, MANAGER (own merchant only), SUPER_ADMIN (all)
     */
    @GetMapping("/logs")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<Page<ActionLogResponse>> getLogs(
            @RequestParam UUID merchantId,
            @RequestParam(required = false) String actionType,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        // Validate merchant access
        User currentUser = getCurrentUser();
        validateMerchantAccess(currentUser, merchantId);

        // Use snake_case column name for native queries
        Pageable pageable = PageRequest.of(page, size, Sort.by("created_at").descending());

        Page<ActionLogResponse> logs;
        if (actionType != null && !actionType.isEmpty()) {
            logs = auditService.getLogsByMerchantAndActionType(merchantId, actionType, pageable);
        } else {
            logs = auditService.getLogsByMerchant(merchantId, pageable);
        }

        return ResponseEntity.ok(logs);
    }

    /**
     * Get all logs (SUPER_ADMIN only)
     */
    @GetMapping("/logs/all")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<Page<ActionLogResponse>> getAllLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        // Method findAllByOrderByCreatedAtDesc already has ordering, no need for extra sort
        Pageable pageable = PageRequest.of(page, size);
        return ResponseEntity.ok(auditService.getAllLogs(pageable));
    }

    /**
     * Get a single log by ID
     */
    @GetMapping("/logs/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<ActionLogResponse> getLogById(@PathVariable Long id) {
        var log = auditService.getLogById(id);
        if (log == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Log not found");
        }
        return ResponseEntity.ok(auditService.toResponse(log));
    }

    /**
     * Get available action types for filtering
     */
    @GetMapping("/action-types")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<List<String>> getActionTypes() {
        return ResponseEntity.ok(auditService.getDistinctActionTypes());
    }

    /**
     * Get available target types for filtering
     */
    @GetMapping("/target-types")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER')")
    public ResponseEntity<List<String>> getTargetTypes() {
        return ResponseEntity.ok(auditService.getDistinctTargetTypes());
    }

    // Helper methods

    private User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof JwtUserPrincipal principal) {
            return userRepository.findById(principal.userId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not authenticated");
    }

    private void validateMerchantAccess(User user, UUID merchantId) {
        // Super admin can access all merchants
        if (isSuperAdmin(user)) {
            return;
        }

        // Manager can only access their own merchant
        if (user.getRole().name().equals("MANAGER")) {
            if (!user.getMerchant().getId().equals(merchantId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied to this merchant");
            }
            return;
        }

        // Admin can only access merchants they are assigned to
        if (user.getRole().name().equals("ADMIN")) {
            boolean hasAccess = adminMerchantRepository.existsByAdminIdAndMerchantId(user.getId(), merchantId);
            if (!hasAccess) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied to this merchant");
            }
        }
    }

    private boolean isSuperAdmin(User user) {
        // root username is super admin (hardcoded check from the system)
        return "root".equals(user.getUsername());
    }
}
