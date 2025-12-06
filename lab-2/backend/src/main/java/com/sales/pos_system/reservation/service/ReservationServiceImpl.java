package com.sales.pos_system.reservation.service;

import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.reservation.dto.*;
import com.sales.pos_system.reservation.entity.Reservation;
import com.sales.pos_system.reservation.repository.ReservationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class ReservationServiceImpl implements ReservationService {

    private final ReservationRepository reservationRepository;
    // private final OrderService orderService; // Inject when needed

    @Override
    public Reservation createReservation(UUID merchantId, ReservationCreateRequest request) {
        // TODO: Implement
        // 1. Check employee availability
        // 2. Create reservation
        // 3. Optionally send notification (if SMS enabled)
        throw new UnsupportedOperationException("Not yet implemented");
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
}
