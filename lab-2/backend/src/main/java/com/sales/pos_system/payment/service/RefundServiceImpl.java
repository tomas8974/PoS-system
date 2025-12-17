package com.sales.pos_system.payment.service;

import com.sales.pos_system.audit.service.AuditService;
import com.sales.pos_system.common.enums.OrderStatus;
import com.sales.pos_system.common.enums.PaymentTransactionStatus;
import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.order.entity.Order;
import com.sales.pos_system.order.repository.OrderRepository;
import com.sales.pos_system.payment.dto.RefundCreateRequest;
import com.sales.pos_system.payment.dto.RefundResponse;
import com.sales.pos_system.payment.entity.OrderPayment;
import com.sales.pos_system.payment.entity.Refund;
import com.sales.pos_system.payment.repository.OrderPaymentRepository;
import com.sales.pos_system.payment.repository.RefundRepository;
import com.sales.pos_system.user.entity.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
@Slf4j
public class RefundServiceImpl implements RefundService {

    private final RefundRepository refundRepository;
    private final OrderRepository orderRepository;
    private final OrderPaymentRepository orderPaymentRepository;
    private final AuditService auditService;

    @Override
    public RefundResponse createRefund(RefundCreateRequest request, User processedBy) {
        log.info("Creating refund for order {} with amount {} cents", request.getOrderId(), request.getAmountCents());

        // 1. Find and validate order
        Order order = orderRepository.findById(request.getOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order", request.getOrderId()));

        // 2. Validate order is CLOSED (can only refund closed orders, not cancelled or already refunded)
        if (order.getStatus() != OrderStatus.CLOSED) {
            if (order.getStatus() == OrderStatus.REFUNDED) {
                throw new IllegalStateException("Order has already been fully refunded");
            }
            throw new IllegalStateException("Can only refund closed orders. Current status: " + order.getStatus());
        }

        // 3. Calculate total paid (CAPTURED payments only)
        Integer totalPaid = order.getPayments().stream()
                .filter(p -> p.getStatus() == PaymentTransactionStatus.CAPTURED)
                .mapToInt(OrderPayment::getAmountCents)
                .sum();

        // 4. Calculate total already refunded
        Integer totalRefunded = refundRepository.findByOrderId(order.getId()).stream()
                .mapToInt(Refund::getAmountCents)
                .sum();

        // 5. Validate refund amount
        Integer refundableAmount = totalPaid - totalRefunded;
        if (request.getAmountCents() > refundableAmount) {
            throw new IllegalArgumentException(
                    String.format("Refund amount (%d cents) exceeds refundable amount (%d cents)",
                            request.getAmountCents(), refundableAmount));
        }

        // 6. Find or validate the payment to refund
        OrderPayment orderPayment;
        if (request.getOrderPaymentId() != null) {
            orderPayment = orderPaymentRepository.findById(request.getOrderPaymentId())
                    .orElseThrow(() -> new ResourceNotFoundException("OrderPayment", request.getOrderPaymentId()));

            if (!orderPayment.getOrder().getId().equals(order.getId())) {
                throw new IllegalArgumentException("Payment does not belong to the specified order");
            }
        } else {
            // Auto-select first CAPTURED payment
            orderPayment = order.getPayments().stream()
                    .filter(p -> p.getStatus() == PaymentTransactionStatus.CAPTURED)
                    .findFirst()
                    .orElseThrow(() -> new IllegalStateException("No captured payment found for this order"));
        }

        // 7. Create and save refund
        Refund refund = Refund.builder()
                .order(order)
                .orderPayment(orderPayment)
                .amountCents(request.getAmountCents())
                .reason(request.getReason())
                .build();

        Refund saved = refundRepository.save(refund);

        // 8. Check if fully refunded and update order status
        Integer newTotalRefunded = totalRefunded + request.getAmountCents();
        if (newTotalRefunded >= totalPaid) {
            order.setStatus(OrderStatus.REFUNDED);
            orderRepository.save(order);
            log.info("Order {} fully refunded, status changed to REFUNDED", order.getId());
        }

        // 9. Audit log
        auditService.logAction(
                processedBy.getId(),
                "refund.created",
                "Refund",
                saved.getId(),
                null,
                buildRefundAuditData(saved)
        );

        log.info("Refund {} created for order {} with amount {} cents", saved.getId(), order.getId(), request.getAmountCents());

        return mapToResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<RefundResponse> getRefundsByOrder(UUID orderId) {
        return refundRepository.findByOrderId(orderId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public RefundResponse getRefundById(UUID refundId) {
        Refund refund = refundRepository.findById(refundId)
                .orElseThrow(() -> new ResourceNotFoundException("Refund", refundId));
        return mapToResponse(refund);
    }

    private RefundResponse mapToResponse(Refund refund) {
        return RefundResponse.builder()
                .id(refund.getId())
                .orderId(refund.getOrder().getId())
                .orderPaymentId(refund.getOrderPayment().getId())
                .amountCents(refund.getAmountCents())
                .reason(refund.getReason())
                .createdAt(refund.getCreatedAt())
                .build();
    }

    private Map<String, Object> buildRefundAuditData(Refund refund) {
        Map<String, Object> data = new HashMap<>();
        data.put("refundId", refund.getId().toString());
        data.put("orderId", refund.getOrder().getId().toString());
        data.put("orderPaymentId", refund.getOrderPayment().getId().toString());
        data.put("amountCents", refund.getAmountCents());
        data.put("reason", refund.getReason());
        return data;
    }
}
