package com.medicalstore.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProfitLossDto {
    private LocalDate startDate;
    private LocalDate endDate;
    private BigDecimal totalSales;
    private BigDecimal totalPurchases;
    private BigDecimal totalReturns;
    private BigDecimal grossProfit;
    private BigDecimal netProfit;
    private BigDecimal profitMargin; // Percentage
}

