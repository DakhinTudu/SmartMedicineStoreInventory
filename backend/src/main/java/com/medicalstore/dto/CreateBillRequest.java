package com.medicalstore.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

import java.util.List;
import java.util.UUID;

@Data
public class CreateBillRequest {
    @NotEmpty(message = "Bill must have at least one item")
    @Valid
    private List<BillItemDto> items;
    
    private UUID customerId;
    private String paymentMode; // CASH, UPI, CARD, CREDIT
    private String notes;
}

