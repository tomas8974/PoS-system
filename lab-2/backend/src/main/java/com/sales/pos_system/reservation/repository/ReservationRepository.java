package com.sales.pos_system.reservation.repository;

import com.sales.pos_system.common.enums.ReservationStatus;
import com.sales.pos_system.reservation.entity.Reservation;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ReservationRepository extends JpaRepository<Reservation, UUID> {

    @EntityGraph(attributePaths = {"service", "merchant", "employee"})
    List<Reservation> findByMerchantId(UUID merchantId);

    @EntityGraph(attributePaths = {"service", "merchant", "employee"})
    Page<Reservation> findAllReservationsByMerchantId(UUID merchantId, Pageable pageable);

    List<Reservation> findByEmployeeId(UUID employeeId);

    @Query("SELECT r FROM Reservation r WHERE r.employee.id = :employeeId " +
            "AND r.status NOT IN ('CANCELLED', 'COMPLETED') " +
            "AND ((r.startTime <= :endTime AND r.endTime >= :startTime))")
    List<Reservation> findConflictingReservations(UUID employeeId, LocalDateTime startTime, LocalDateTime endTime);

    @EntityGraph(attributePaths = {"service", "merchant", "employee"})
    List<Reservation> findByEmployeeIdAndStartTimeBetween(UUID employeeId, LocalDateTime start, LocalDateTime end);

    @EntityGraph(attributePaths = {"service", "merchant", "employee"})
    Page<Reservation> findAllReservationsByEmployeeIdAndStartTimeBetween(
            UUID employeeId,
            LocalDateTime start,
            LocalDateTime end,
            Pageable pageable
    );

    List<Reservation> findByMerchantIdAndStatus(UUID merchantId, ReservationStatus status);

    @EntityGraph(attributePaths = {"service", "merchant", "employee"})
    Optional<Reservation> findWithDetailsById(UUID id);
}
