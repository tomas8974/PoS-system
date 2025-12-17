package com.sales.pos_system.payment.service;

import com.sales.pos_system.payment.dto.RefundCreateRequest;
import com.sales.pos_system.payment.dto.RefundResponse;
import com.sales.pos_system.user.entity.User;

import java.util.List;
import java.util.UUID;

public interface RefundService {

    /**
     * Create a new refund for a closed order.
     *
     * @param request The refund details
     * @param processedBy The user creating the refund
     * @return The created refund
     */
    RefundResponse createRefund(RefundCreateRequest request, User processedBy);

    /**
     * Get all refunds for an order.
     *
     * @param orderId The order ID
     * @return List of refunds
     */
    List<RefundResponse> getRefundsByOrder(UUID orderId);

    /**
     * Get a specific refund by ID.
     *
     * @param refundId The refund ID
     * @return The refund
     */
    RefundResponse getRefundById(UUID refundId);
}
