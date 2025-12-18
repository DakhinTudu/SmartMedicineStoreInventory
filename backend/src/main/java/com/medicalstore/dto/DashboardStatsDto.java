package com.medicalstore.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DashboardStatsDto {
    private Long totalMedicines;
    private Long lowStockCount;
    private Long expiringSoonCount;
    private BigDecimal todaySales;
    private Long todayBills;
    private BigDecimal monthlySales;
    private List<MedicineDto> expiringMedicines;
    private List<MedicineDto> lowStockMedicines;
}

