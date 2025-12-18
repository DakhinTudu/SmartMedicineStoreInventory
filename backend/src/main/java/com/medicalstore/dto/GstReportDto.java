package com.medicalstore.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GstReportDto {
    private LocalDate startDate;
    private LocalDate endDate;
    private BigDecimal totalSales;
    private BigDecimal totalPurchases;
    private BigDecimal gstOnSales; // Assuming 18% GST
    private BigDecimal gstOnPurchases;
    private BigDecimal netGstPayable;
    private List<GstItemDto> salesItems;
    private List<GstItemDto> purchaseItems;
}

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
class GstItemDto {
    private String billNumber;
    private LocalDate date;
    private BigDecimal amount;
    private BigDecimal gstAmount;
}

