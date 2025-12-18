package com.medicalstore.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BillResponse {
    private UUID id;
    private String billNumber;
    private LocalDateTime createdAt;
    private BigDecimal totalAmount;
    private String createdBy;
    private UUID customerId;
    private String customerName;
    private String paymentMode;
    private String notes;
    private List<BillItemResponse> items;
}

