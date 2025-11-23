package com.sales.pos_system.reservation.service;

import com.sales.pos_system.reservation.dto.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public interface ReservationService {

    ReservationResponse createReservation(UUID merchantId, ReservationCreateRequest request);

    ReservationResponse getReservationById(UUID id);

    List<ReservationResponse> getReservationsByMerchant(UUID merchantId);

    List<ReservationResponse> getReservationsByEmployee(UUID employeeId, LocalDateTime start, LocalDateTime end);

    ReservationResponse updateReservationStatus(UUID id, ReservationStatusUpdateRequest request);

    ReservationResponse cancelReservation(UUID id);

    // Check employee availability
    boolean isEmployeeAvailable(UUID employeeId, LocalDateTime startTime, LocalDateTime endTime);

    // Generate order from completed reservation
    UUID generateOrderFromReservation(UUID reservationId);
}
