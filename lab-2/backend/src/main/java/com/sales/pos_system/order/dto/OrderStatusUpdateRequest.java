package com.sales.pos_system.order.dto;

import com.sales.pos_system.common.enums.OrderStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class OrderStatusUpdateRequest {
    @NotNull
    private OrderStatus status;
}
