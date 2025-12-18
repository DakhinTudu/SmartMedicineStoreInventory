package com.medicalstore.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StockValuationDto {
    private Long totalMedicines;
    private Long totalUnits;
    private BigDecimal totalStockValueAtPurchase; // Based on purchase price
    private BigDecimal totalStockValueAtSale; // Based on sale price
    private BigDecimal potentialProfit; // Difference between sale and purchase value
}

