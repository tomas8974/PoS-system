package com.sales.pos_system.reservation.dto;

import com.sales.pos_system.reservation.entity.Reservation;
import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class ReservationCreateResult {
    private Reservation reservation;
    private boolean smsSent;
}
