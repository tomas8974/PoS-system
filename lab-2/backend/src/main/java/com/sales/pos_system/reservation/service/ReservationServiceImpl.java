package com.sales.pos_system.reservation.service;

import com.sales.pos_system.catalog.repository.ServiceRepository;
import com.sales.pos_system.common.enums.ReservationStatus;
import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.merchant.entity.Merchant;
import com.sales.pos_system.merchant.service.MerchantService;
import com.sales.pos_system.reservation.dto.*;
import com.sales.pos_system.reservation.entity.Reservation;
import com.sales.pos_system.reservation.repository.ReservationRepository;
import com.sales.pos_system.sms.service.SmsService;
import com.sales.pos_system.user.entity.User;
import com.sales.pos_system.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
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

    @Override
    public Reservation createReservation(UUID merchantId, ReservationCreateRequest request) {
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
        sendReservationSms(merchant, service, saved);

        return saved;
    }

    @Override
    @Transactional(readOnly = true)
    public Reservation getReservationById(UUID id) {
        Reservation reservation = reservationRepository.findById(id)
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
    public Reservation updateReservationStatus(UUID id, ReservationStatusUpdateRequest request) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public Reservation cancelReservation(UUID id) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not yet implemented");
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
        // TODO: Implement
        // 1. Get reservation details
        // 2. Create pre-populated order with service line item
        // 3. Return new order ID
        throw new UnsupportedOperationException("Not yet implemented");
    }

    // ==================== PRIVATE HELPERS ====================

    private void sendReservationSms(Merchant merchant,
                                    com.sales.pos_system.catalog.entity.Service service,
                                    Reservation reservation) {
        Map<String, String> contact = reservation.getCustomerContact();
        if (contact == null || contact.get("phone") == null) {
            log.debug("No phone number for reservation SMS");
            return;
        }

        String customerName = contact.getOrDefault("name", "Customer");
        String customerPhone = contact.get("phone");
        String serviceName = service.getName();
        String dateTime = reservation.getStartTime().format(
                DateTimeFormatter.ofPattern("MMM d, yyyy 'at' h:mm a"));
        String merchantAddress = formatMerchantAddress(merchant.getAddress());

        smsService.sendReservationConfirmation(
                merchant.getId(),
                customerPhone,
                customerName,
                serviceName,
                dateTime,
                merchantAddress);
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
}
