package com.medicalstore.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DayEndReportDto {
    private LocalDate date;
    private Long totalBills;
    private BigDecimal totalSales;
    private BigDecimal cashSales;
    private BigDecimal upiSales;
    private BigDecimal cardSales;
    private BigDecimal creditSales;
    private Long totalItemsSold;
    private Long totalReturns;
    private BigDecimal totalReturnAmount;
    private Map<String, Long> paymentModeBreakdown;
}

