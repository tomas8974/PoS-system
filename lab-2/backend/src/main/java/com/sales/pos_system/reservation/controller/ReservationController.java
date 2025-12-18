package com.sales.pos_system.reservation.controller;

import com.sales.pos_system.reservation.dto.*;
import com.sales.pos_system.reservation.entity.Reservation;
import com.sales.pos_system.reservation.service.ReservationService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/reservations")
@RequiredArgsConstructor
public class ReservationController {

    private final ReservationService reservationService;

    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ReservationResponse> createReservation(
            @RequestParam UUID merchantId,
            @Valid @RequestBody ReservationCreateRequest request) {
        ReservationCreateResult result = reservationService.createReservation(merchantId, request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(mapToResponse(result.getReservation(), result.isSmsSent()));
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ReservationResponse> getReservationById(@PathVariable UUID id) {
        return ResponseEntity.ok(mapToResponse(reservationService.getReservationById(id)));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<List<ReservationResponse>> getReservationsByMerchant(
            @RequestParam UUID merchantId) {
        List<Reservation> reservations = reservationService.getReservationsByMerchant(merchantId);
        List<ReservationResponse> responses = reservations.stream()
                .map(this::mapToResponse)
                .toList();
        return ResponseEntity.ok(responses);
    }

    @GetMapping("/paged")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<Page<ReservationResponse>> findAllReservationsByMerchant(
            @RequestParam UUID merchantId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "startTime") String sortBy,
            @RequestParam(defaultValue = "false") boolean ascending
    ) {
        Sort sort = ascending ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);
        Page<Reservation> reservations = reservationService.findAllReservationsByMerchant(merchantId, pageable);
        Page<ReservationResponse> responses = reservations.map(this::mapToResponse);
        return ResponseEntity.ok(responses);
    }

    @GetMapping("/employee/{employeeId}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<List<ReservationResponse>> getReservationsByEmployee(
            @PathVariable UUID employeeId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime end) {
        List<Reservation> reservations = reservationService.getReservationsByEmployee(employeeId, start, end);
        List<ReservationResponse> responses = reservations.stream()
                .map(this::mapToResponse)
                .toList();
        return ResponseEntity.ok(responses);
    }

    @GetMapping("/employee/{employeeId}/paged")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<Page<ReservationResponse>> findAllReservationsByEmployee(
            @PathVariable UUID employeeId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime end,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "startTime") String sortBy,
            @RequestParam(defaultValue = "false") boolean ascending
    ) {
        Sort sort = ascending ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);
        Page<Reservation> reservations = reservationService.findAllReservationsByEmployee(employeeId, start, end, pageable);
        Page<ReservationResponse> responses = reservations.map(this::mapToResponse);
        return ResponseEntity.ok(responses);
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<ReservationResponse> updateReservationStatus(
            @PathVariable UUID id,
            @Valid @RequestBody ReservationStatusUpdateRequest request) {
        return ResponseEntity.ok(mapToResponse(reservationService.updateReservationStatus(id, request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ReservationResponse> cancelReservation(@PathVariable UUID id) {
        return ResponseEntity.ok(mapToResponse(reservationService.cancelReservation(id)));
    }

    @GetMapping("/availability")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Boolean> checkAvailability(
            @RequestParam UUID employeeId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startTime,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endTime) {
        return ResponseEntity.ok(reservationService.isEmployeeAvailable(employeeId, startTime, endTime));
    }

    @PostMapping("/{id}/generate-order")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'MANAGER', 'EMPLOYEE')")
    public ResponseEntity<UUID> generateOrderFromReservation(@PathVariable UUID id) {
        return ResponseEntity.ok(reservationService.generateOrderFromReservation(id));
    }

    private ReservationResponse mapToResponse(Reservation reservation) {
        return mapToResponse(reservation, null);
    }

    private ReservationResponse mapToResponse(Reservation reservation, Boolean smsSent) {
        return ReservationResponse.builder()
                .id(reservation.getId())
                .merchantId(reservation.getMerchant().getId())
                .serviceId(reservation.getService().getId())
                .serviceName(reservation.getService().getName())
                .employeeId(reservation.getEmployee().getId())
                .employeeName(reservation.getEmployee().getFullName())
                .customerContact(reservation.getCustomerContact())
                .status(reservation.getStatus())
                .startTime(reservation.getStartTime())
                .endTime(reservation.getEndTime())
                .smsSent(smsSent)
                .build();
    }
}
