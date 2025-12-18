package com.sales.pos_system.payment.controller;

import com.sales.pos_system.payment.dto.RefundCreateRequest;
import com.sales.pos_system.payment.dto.RefundResponse;
import com.sales.pos_system.payment.service.RefundService;
import com.sales.pos_system.user.entity.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/refunds")
@RequiredArgsConstructor
public class RefundController {

    private final RefundService refundService;

    /**
     * Create a new refund for a closed order.
     * Accessible by all authenticated users (EMPLOYEE, MANAGER, ADMIN).
     */
    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<RefundResponse> createRefund(
            @RequestBody @Valid RefundCreateRequest request,
            @AuthenticationPrincipal User user
    ) {
        return ResponseEntity.ok(refundService.createRefund(request, user));
    }

    /**
     * Get a specific refund by ID.
     */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<RefundResponse> getRefundById(@PathVariable UUID id) {
        return ResponseEntity.ok(refundService.getRefundById(id));
    }

    /**
     * Get all refunds for a specific order.
     */
    @GetMapping("/order/{orderId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<List<RefundResponse>> getRefundsByOrder(@PathVariable UUID orderId) {
        return ResponseEntity.ok(refundService.getRefundsByOrder(orderId));
    }
}
