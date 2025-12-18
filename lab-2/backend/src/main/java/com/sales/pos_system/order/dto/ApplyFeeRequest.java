package com.sales.pos_system.order.dto;

import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

import java.util.List;
import java.util.UUID;

@Data
public class ApplyFeeRequest {

    @NotEmpty(message = "At least one fee ID is required")
    private List<UUID> feeIds;
}
