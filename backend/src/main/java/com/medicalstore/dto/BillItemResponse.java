package com.medicalstore.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BillItemResponse {
    private UUID id;
    private UUID medicineId;
    private String medicineName;
    private String barcode;
    private Integer quantity;
    private BigDecimal unitPrice;
    private BigDecimal subtotal;
}

