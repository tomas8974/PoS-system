package com.sales.pos_system.reservation.service;

import com.sales.pos_system.audit.service.AuditService;
import com.sales.pos_system.catalog.repository.ServiceRepository;
import com.sales.pos_system.common.enums.ReservationStatus;
import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.merchant.entity.Merchant;
import com.sales.pos_system.merchant.service.MerchantService;
import com.sales.pos_system.order.dto.OrderCreateRequest;
import com.sales.pos_system.order.dto.OrderLineCreateRequest;
import com.sales.pos_system.order.entity.Order;
import com.sales.pos_system.order.service.OrderService;
import com.sales.pos_system.reservation.dto.*;
import com.sales.pos_system.reservation.entity.Reservation;
import com.sales.pos_system.reservation.repository.ReservationRepository;
import com.sales.pos_system.sms.service.SmsService;
import com.sales.pos_system.user.entity.User;
import com.sales.pos_system.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
@Slf4j
public class ReservationServiceImpl implements ReservationService {

    private final ReservationRepository reservationRepository;
    private final MerchantService merchantService;
    private final ServiceRepository serviceRepository;
    private final UserRepository userRepository;
    private final SmsService smsService;
    private final OrderService orderService;
    private final AuditService auditService;

    @Override
    public ReservationCreateResult createReservation(UUID merchantId, ReservationCreateRequest request) {
        // 1. Fetch entities
        Merchant merchant = merchantService.getMerchantById(merchantId);

        com.sales.pos_system.catalog.entity.Service service = serviceRepository.findById(request.getServiceId())
                .orElseThrow(() -> new ResourceNotFoundException("Service", request.getServiceId()));

        User employee = userRepository.findById(request.getEmployeeId())
                .orElseThrow(() -> new ResourceNotFoundException("Employee", request.getEmployeeId()));

        // 2. Calculate end time from service duration
        LocalDateTime startTime = request.getStartTime();
        int duration = service.getDurationMinutes() != null ? service.getDurationMinutes() : 60;
        LocalDateTime endTime = startTime.plusMinutes(duration);

        // 3. Check employee availability
        if (!isEmployeeAvailable(request.getEmployeeId(), startTime, endTime)) {
            throw new IllegalStateException("Employee is not available at the requested time");
        }

        // 4. Create and save reservation
        Reservation reservation = Reservation.builder()
                .merchant(merchant)
                .service(service)
                .employee(employee)
                .customerContact(request.getCustomerContact())
                .startTime(startTime)
                .endTime(endTime)
                .status(ReservationStatus.BOOKED)
                .build();

        Reservation saved = reservationRepository.save(reservation);

        // 5. Send SMS notification (non-blocking - failure doesn't break flow)
        boolean smsSent = sendReservationSms(merchant, service, saved);

        // Audit log: reservation created
        auditService.logAction(
                employee.getId(),
                "reservation.created",
                "Reservation",
                saved.getId(),
                null,
                buildReservationAuditData(saved)
        );

        return new ReservationCreateResult(saved, smsSent);
    }

    @Override
    @Transactional(readOnly = true)
    public Reservation getReservationById(UUID id) {
        Reservation reservation = reservationRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation", id));
        return reservation;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Reservation> getReservationsByMerchant(UUID merchantId) {
        return reservationRepository.findByMerchantId(merchantId).stream().toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<Reservation> getReservationsByEmployee(UUID employeeId, LocalDateTime start, LocalDateTime end) {
        return reservationRepository.findByEmployeeIdAndStartTimeBetween(employeeId, start, end).stream().toList();
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Reservation> findAllReservationsByMerchant(UUID merchantId, Pageable pageable) {
        return reservationRepository.findAllReservationsByMerchantId(merchantId, pageable);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<Reservation> findAllReservationsByEmployee(UUID employeeId, LocalDateTime start,
                                                           LocalDateTime end, Pageable pageable) {
        return reservationRepository.findAllReservationsByEmployeeIdAndStartTimeBetween(
                employeeId,
                start,
                end,
                pageable
        );
    }

    @Override
    public Reservation updateReservationStatus(UUID id, ReservationStatusUpdateRequest request) {
        log.info("Updating reservation {} status to {}", id, request.getStatus());

        Reservation reservation = reservationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation", id));

        ReservationStatus currentStatus = reservation.getStatus();
        ReservationStatus newStatus = request.getStatus();

        // Validate state transition
        validateStatusTransition(currentStatus, newStatus);

        Map<String, Object> dataBefore = buildReservationAuditData(reservation);

        reservation.setStatus(newStatus);
        Reservation saved = reservationRepository.save(reservation);

        // Audit log: reservation status updated
        auditService.logAction(
                reservation.getEmployee().getId(),
                "reservation.status_updated",
                "Reservation",
                saved.getId(),
                dataBefore,
                buildReservationAuditData(saved)
        );

        log.info("Reservation {} status updated from {} to {}", id, currentStatus, newStatus);
        return saved;
    }

    @Override
    public Reservation cancelReservation(UUID id) {
        log.info("Cancelling reservation {}", id);

        Reservation reservation = reservationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation", id));

        // Cannot cancel already completed or cancelled reservations
        if (reservation.getStatus() == ReservationStatus.COMPLETED) {
            throw new IllegalStateException("Cannot cancel a completed reservation");
        }
        if (reservation.getStatus() == ReservationStatus.CANCELLED) {
            throw new IllegalStateException("Reservation is already cancelled");
        }

        Map<String, Object> dataBefore = buildReservationAuditData(reservation);

        reservation.setStatus(ReservationStatus.CANCELLED);
        Reservation saved = reservationRepository.save(reservation);

        // Audit log: reservation cancelled
        auditService.logAction(
                reservation.getEmployee().getId(),
                "reservation.cancelled",
                "Reservation",
                saved.getId(),
                dataBefore,
                buildReservationAuditData(saved)
        );

        // Send cancellation SMS (non-blocking)
        sendCancellationSms(reservation);

        log.info("Reservation {} has been cancelled", id);
        return saved;
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isEmployeeAvailable(UUID employeeId, LocalDateTime startTime, LocalDateTime endTime) {
        List<Reservation> conflicts = reservationRepository.findConflictingReservations(
                employeeId, startTime, endTime);
        return conflicts.isEmpty();
    }

    @Override
    public UUID generateOrderFromReservation(UUID reservationId) {
        log.info("Generating order from reservation {}", reservationId);

        Reservation reservation = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation", reservationId));

        // Cannot generate order from cancelled reservations
        if (reservation.getStatus() == ReservationStatus.CANCELLED) {
            throw new IllegalStateException("Cannot generate order from cancelled reservation");
        }

        // Build order line from reservation service
        OrderLineCreateRequest lineRequest = OrderLineCreateRequest.builder()
                .serviceId(reservation.getService().getId())
                .employeeId(reservation.getEmployee().getId())
                .quantity(1)
                .build();

        OrderCreateRequest orderRequest = OrderCreateRequest.builder()
                .items(List.of(lineRequest))
                .build();

        // Create order using OrderService
        Order order = orderService.createOrder(
                reservation.getMerchant().getId(),
                reservation.getEmployee().getId(),
                orderRequest
        );

        log.info("Generated order {} from reservation {}", order.getId(), reservationId);
        return order.getId();
    }

    // ==================== PRIVATE HELPERS ====================

    private void validateStatusTransition(ReservationStatus current, ReservationStatus newStatus) {
        // Define valid transitions
        // BOOKED -> IN_PROGRESS, CANCELLED
        // IN_PROGRESS -> COMPLETED, CANCELLED
        // COMPLETED -> (no transitions allowed)
        // CANCELLED -> (no transitions allowed)

        if (current == ReservationStatus.COMPLETED) {
            throw new IllegalStateException("Cannot change status of a completed reservation");
        }
        if (current == ReservationStatus.CANCELLED) {
            throw new IllegalStateException("Cannot change status of a cancelled reservation");
        }

        boolean isValidTransition = switch (current) {
            case BOOKED -> newStatus == ReservationStatus.IN_PROGRESS || newStatus == ReservationStatus.CANCELLED;
            case IN_PROGRESS -> newStatus == ReservationStatus.COMPLETED || newStatus == ReservationStatus.CANCELLED;
            default -> false;
        };

        if (!isValidTransition) {
            throw new IllegalStateException(
                    String.format("Invalid status transition from %s to %s", current, newStatus));
        }
    }

    private void sendCancellationSms(Reservation reservation) {
        try {
            Map<String, String> contact = reservation.getCustomerContact();
            if (contact == null || contact.get("phone") == null) {
                log.debug("No phone number for cancellation SMS");
                return;
            }

            String customerName = contact.getOrDefault("name", "Customer");
            String customerPhone = contact.get("phone");
            String serviceName = reservation.getService().getName();
            String dateTime = reservation.getStartTime().format(
                    DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));

            smsService.sendReservationCancellation(
                    reservation.getMerchant().getId(),
                    customerPhone,
                    customerName,
                    serviceName);
        } catch (Exception e) {
            log.warn("Failed to send cancellation SMS for reservation {}: {}", reservation.getId(), e.getMessage());
        }
    }

    private boolean sendReservationSms(Merchant merchant,
                                    com.sales.pos_system.catalog.entity.Service service,
                                    Reservation reservation) {
        Map<String, String> contact = reservation.getCustomerContact();
        if (contact == null || contact.get("phone") == null) {
            log.debug("No phone number for reservation SMS");
            return false;
        }

        try {
            String customerName = contact.getOrDefault("name", "Customer");
            String customerPhone = contact.get("phone");
            String serviceName = service.getName();
            // Use European date format with 24-hour military time
            String dateTime = reservation.getStartTime().format(
                    DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")) + " (UTC+2)";
            String merchantAddress = formatMerchantAddress(merchant.getAddress());

            smsService.sendReservationConfirmation(
                    merchant.getId(),
                    customerPhone,
                    customerName,
                    serviceName,
                    dateTime,
                    merchantAddress);
            log.info("SMS sent successfully for reservation {}", reservation.getId());
            return true;
        } catch (Exception e) {
            log.warn("Failed to send SMS for reservation {}: {}", reservation.getId(), e.getMessage());
            return false;
        }
    }

    private String formatMerchantAddress(Map<String, Object> address) {
        if (address == null || address.isEmpty()) {
            return "our location";
        }
        StringBuilder sb = new StringBuilder();
        if (address.get("street") != null) {
            sb.append(address.get("street"));
        }
        if (address.get("city") != null) {
            if (sb.length() > 0) {
                sb.append(", ");
            }
            sb.append(address.get("city"));
        }
        return sb.length() > 0 ? sb.toString() : "our location";
    }

    private Map<String, Object> buildReservationAuditData(Reservation reservation) {
        Map<String, Object> data = new HashMap<>();
        data.put("reservationId", reservation.getId().toString());
        data.put("merchantId", reservation.getMerchant().getId().toString());
        data.put("serviceId", reservation.getService().getId().toString());
        data.put("employeeId", reservation.getEmployee().getId().toString());
        data.put("status", reservation.getStatus().toString());
        data.put("startTime", reservation.getStartTime().toString());
        data.put("endTime", reservation.getEndTime().toString());
        return data;
    }
}
