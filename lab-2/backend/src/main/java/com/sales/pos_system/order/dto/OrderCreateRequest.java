package com.sales.pos_system.order.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class OrderCreateRequest {
    private List<OrderLineCreateRequest> items;
}
