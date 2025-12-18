package com.sales.pos_system.reservation.service;

import com.sales.pos_system.reservation.dto.*;
import com.sales.pos_system.reservation.entity.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface ReservationService {

    ReservationCreateResult createReservation(UUID merchantId, ReservationCreateRequest request);

    Reservation getReservationById(UUID id);

    List<Reservation> getReservationsByMerchant(UUID merchantId);

    Page<Reservation> findAllReservationsByMerchant(UUID merchantId, Pageable pageable);

    List<Reservation> getReservationsByEmployee(UUID employeeId, LocalDateTime start, LocalDateTime end);

    Page<Reservation> findAllReservationsByEmployee(UUID employeeId, LocalDateTime start,
                                                    LocalDateTime end, Pageable pageable);

    Reservation updateReservationStatus(UUID id, ReservationStatusUpdateRequest request);

    Reservation cancelReservation(UUID id);

    // Check employee availability
    boolean isEmployeeAvailable(UUID employeeId, LocalDateTime startTime, LocalDateTime endTime);

    // Generate order from completed reservation
    UUID generateOrderFromReservation(UUID reservationId);
}
