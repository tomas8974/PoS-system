package com.sales.pos_system.reservation.entity;

import com.sales.pos_system.catalog.entity.Service;
import com.sales.pos_system.common.entity.BaseEntity;
import com.sales.pos_system.common.enums.ReservationStatus;
import com.sales.pos_system.merchant.entity.Merchant;
import com.sales.pos_system.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.Map;

@Entity
@Table(name = "reservations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Reservation extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "merchant_id", nullable = false)
    private Merchant merchant;

    // Lightweight customer contact (GDPR-friendly: no full customer entity)
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "customer_contact", columnDefinition = "jsonb")
    private Map<String, String> customerContact; // {name, phone, email}

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "service_id", nullable = false)
    private Service service;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "employee_id", nullable = false)
    private User employee;

    @Column(name = "start_time", nullable = false)
    private LocalDateTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalDateTime endTime;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private ReservationStatus status = ReservationStatus.BOOKED;
}
