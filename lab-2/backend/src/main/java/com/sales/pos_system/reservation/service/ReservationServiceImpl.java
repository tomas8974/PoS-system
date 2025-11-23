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
    public ReservationResponse createReservation(UUID merchantId, ReservationCreateRequest request) {
        // TODO: Implement
        // 1. Check employee availability
        // 2. Create reservation
        // 3. Optionally send notification (if SMS enabled)
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    @Transactional(readOnly = true)
    public ReservationResponse getReservationById(UUID id) {
        Reservation reservation = reservationRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Reservation", id));
        return mapToResponse(reservation);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReservationResponse> getReservationsByMerchant(UUID merchantId) {
        return reservationRepository.findByMerchantId(merchantId).stream()
            .map(this::mapToResponse)
            .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReservationResponse> getReservationsByEmployee(UUID employeeId, LocalDateTime start, LocalDateTime end) {
        return reservationRepository.findByEmployeeIdAndStartTimeBetween(employeeId, start, end).stream()
            .map(this::mapToResponse)
            .toList();
    }

    @Override
    public ReservationResponse updateReservationStatus(UUID id, ReservationStatusUpdateRequest request) {
        // TODO: Implement
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public ReservationResponse cancelReservation(UUID id) {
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

    private ReservationResponse mapToResponse(Reservation reservation) {
        return ReservationResponse.builder()
            .id(reservation.getId())
            .status(reservation.getStatus())
            .startTime(reservation.getStartTime())
            .endTime(reservation.getEndTime())
            .build();
    }
}
