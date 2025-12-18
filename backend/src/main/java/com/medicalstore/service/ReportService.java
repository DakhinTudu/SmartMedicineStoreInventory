package com.medicalstore.service;

import com.medicalstore.dto.DashboardStatsDto;
import com.medicalstore.dto.DayEndReportDto;
import com.medicalstore.dto.GstReportDto;
import com.medicalstore.dto.MedicineDto;
import com.medicalstore.dto.ProfitLossDto;
import com.medicalstore.dto.SalesReportDto;
import com.medicalstore.dto.StockValuationDto;
import com.medicalstore.entity.Medicine;
import com.medicalstore.repository.BillItemRepository;
import com.medicalstore.repository.BillRepository;
import com.medicalstore.repository.MedicineRepository;
import com.medicalstore.repository.PurchaseRepository;
import com.medicalstore.repository.ReturnRepository;
import com.medicalstore.security.StoreContext;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final BillRepository billRepository;
    private final BillItemRepository billItemRepository;
    private final MedicineRepository medicineRepository;
    private final PurchaseRepository purchaseRepository;
    private final ReturnRepository returnRepository;
    private final MedicineService medicineService;
    private final StoreContext storeContext;

    public SalesReportDto getSalesReport(LocalDate startDate, LocalDate endDate) {
        UUID storeId = storeContext.getCurrentStoreId();
        LocalDateTime startDateTime = startDate.atStartOfDay();
        LocalDateTime endDateTime = endDate.plusDays(1).atStartOfDay();

        Long totalBills = billRepository.countBillsByStoreAndDateRange(storeId, startDateTime, endDateTime);
        Double totalSalesDouble = billRepository.getTotalSalesByStoreAndDateRange(storeId, startDateTime, endDateTime);
        BigDecimal totalSales = BigDecimal.valueOf(totalSalesDouble != null ? totalSalesDouble : 0.0);
        
        BigDecimal averageBillAmount = totalBills > 0 
                ? totalSales.divide(BigDecimal.valueOf(totalBills), 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        return SalesReportDto.builder()
                .startDate(startDateTime)
                .endDate(endDateTime)
                .totalBills(totalBills)
                .totalSales(totalSales)
                .averageBillAmount(averageBillAmount)
                .build();
    }

    public DashboardStatsDto getDashboardStats() {
        UUID storeId = storeContext.getCurrentStoreId();
        
        // Total medicines
        Long totalMedicines = (long) medicineRepository.findByStoreId(storeId, org.springframework.data.domain.Pageable.unpaged()).getContent().size();
        
        // Low stock (threshold: 5 units as per requirements) - get count only
        Page<MedicineDto> lowStockPage = medicineService.getLowStockMedicines(5, PageRequest.of(0, 1));
        Long lowStockCount = lowStockPage.getTotalElements();
        List<MedicineDto> lowStockMedicines = medicineService.getLowStockMedicines(5, PageRequest.of(0, 5)).getContent();
        
        // Expiring soon (30 days) - get count only
        Page<MedicineDto> expiringPage = medicineService.getExpiringMedicines(30, PageRequest.of(0, 1));
        Long expiringSoonCount = expiringPage.getTotalElements();
        List<MedicineDto> expiringMedicines = medicineService.getExpiringMedicines(30, PageRequest.of(0, 5)).getContent();
        
        // Today's sales
        LocalDate today = LocalDate.now();
        LocalDateTime todayStart = today.atStartOfDay();
        LocalDateTime todayEnd = today.plusDays(1).atStartOfDay();
        Long todayBills = billRepository.countBillsByStoreAndDateRange(storeId, todayStart, todayEnd);
        Double todaySalesDouble = billRepository.getTotalSalesByStoreAndDateRange(storeId, todayStart, todayEnd);
        BigDecimal todaySales = BigDecimal.valueOf(todaySalesDouble != null ? todaySalesDouble : 0.0);
        
        // Monthly sales
        LocalDate monthStart = today.withDayOfMonth(1);
        LocalDateTime monthStartDateTime = monthStart.atStartOfDay();
        LocalDateTime monthEndDateTime = today.plusDays(1).atStartOfDay();
        Double monthlySalesDouble = billRepository.getTotalSalesByStoreAndDateRange(storeId, monthStartDateTime, monthEndDateTime);
        BigDecimal monthlySales = BigDecimal.valueOf(monthlySalesDouble != null ? monthlySalesDouble : 0.0);

        return DashboardStatsDto.builder()
                .totalMedicines(totalMedicines)
                .lowStockCount(lowStockCount)
                .expiringSoonCount(expiringSoonCount)
                .todaySales(todaySales)
                .todayBills(todayBills)
                .monthlySales(monthlySales)
                .expiringMedicines(expiringMedicines)
                .lowStockMedicines(lowStockMedicines)
                .build();
    }

    public Page<Object[]> getTopSellingMedicines(LocalDate startDate, LocalDate endDate, Pageable pageable) {
        UUID storeId = storeContext.getCurrentStoreId();
        LocalDateTime startDateTime = startDate.atStartOfDay();
        LocalDateTime endDateTime = endDate.plusDays(1).atStartOfDay();
        
        Page<Object[]> results = billItemRepository.findTopSellingMedicines(storeId, startDateTime, endDateTime, pageable);
        return results.map(result -> {
            String medicineIdStr = (String) result[0];
            UUID medicineId = UUID.fromString(medicineIdStr);
            Long quantity = ((Number) result[1]).longValue();
            Medicine medicine = medicineRepository.findById(medicineId).orElse(null);
            String medicineName = medicine != null ? medicine.getName() : "Unknown";
            return new Object[]{quantity, medicineName};
        });
    }

    public Page<Object[]> getLeastSellingMedicines(LocalDate startDate, LocalDate endDate, Pageable pageable) {
        UUID storeId = storeContext.getCurrentStoreId();
        LocalDateTime startDateTime = startDate.atStartOfDay();
        LocalDateTime endDateTime = endDate.plusDays(1).atStartOfDay();
        
        Page<Object[]> results = billItemRepository.findLeastSellingMedicines(storeId, startDateTime, endDateTime, pageable);
        return results.map(result -> {
            String medicineIdStr = (String) result[0];
            UUID medicineId = UUID.fromString(medicineIdStr);
            Long quantity = ((Number) result[1]).longValue();
            Medicine medicine = medicineRepository.findById(medicineId).orElse(null);
            String medicineName = medicine != null ? medicine.getName() : "Unknown";
            return new Object[]{quantity, medicineName};
        });
    }

    public Page<MedicineDto> getExpiredMedicines(Pageable pageable) {
        return medicineService.getExpiredMedicines(pageable);
    }

    public Page<MedicineDto> getWastedMedicines(Pageable pageable) {
        return medicineService.getWastedMedicines(pageable);
    }

    public GstReportDto getGstReport(LocalDate startDate, LocalDate endDate) {
        UUID storeId = storeContext.getCurrentStoreId();
        LocalDateTime startDateTime = startDate.atStartOfDay();
        LocalDateTime endDateTime = endDate.plusDays(1).atStartOfDay();

        // Sales
        Double totalSalesDouble = billRepository.getTotalSalesByStoreAndDateRange(storeId, startDateTime, endDateTime);
        BigDecimal totalSales = BigDecimal.valueOf(totalSalesDouble != null ? totalSalesDouble : 0.0);

        // Purchases
        Double totalPurchasesDouble = purchaseRepository.sumTotalAmountByStoreAndDateRange(storeId, startDate, endDate);
        BigDecimal totalPurchases = BigDecimal.valueOf(totalPurchasesDouble != null ? totalPurchasesDouble : 0.0);

        // GST Calculation (assuming 18% GST)
        BigDecimal gstRate = new BigDecimal("0.18");
        BigDecimal gstOnSales = totalSales.multiply(gstRate).divide(BigDecimal.ONE.add(gstRate), 2, RoundingMode.HALF_UP);
        BigDecimal gstOnPurchases = totalPurchases.multiply(gstRate).divide(BigDecimal.ONE.add(gstRate), 2, RoundingMode.HALF_UP);
        BigDecimal netGstPayable = gstOnSales.subtract(gstOnPurchases);

        return GstReportDto.builder()
                .startDate(startDate)
                .endDate(endDate)
                .totalSales(totalSales)
                .totalPurchases(totalPurchases)
                .gstOnSales(gstOnSales)
                .gstOnPurchases(gstOnPurchases)
                .netGstPayable(netGstPayable)
                .build();
    }

    public ProfitLossDto getProfitLossReport(LocalDate startDate, LocalDate endDate) {
        UUID storeId = storeContext.getCurrentStoreId();
        LocalDateTime startDateTime = startDate.atStartOfDay();
        LocalDateTime endDateTime = endDate.plusDays(1).atStartOfDay();

        // Sales
        Double totalSalesDouble = billRepository.getTotalSalesByStoreAndDateRange(storeId, startDateTime, endDateTime);
        BigDecimal totalSales = BigDecimal.valueOf(totalSalesDouble != null ? totalSalesDouble : 0.0);

        // Purchases
        Double totalPurchasesDouble = purchaseRepository.sumTotalAmountByStoreAndDateRange(storeId, startDate, endDate);
        BigDecimal totalPurchases = BigDecimal.valueOf(totalPurchasesDouble != null ? totalPurchasesDouble : 0.0);

        // Returns
        Double totalReturnsDouble = returnRepository.sumTotalAmountByStoreAndDateRange(storeId, startDateTime, endDateTime);
        BigDecimal totalReturns = BigDecimal.valueOf(totalReturnsDouble != null ? totalReturnsDouble : 0.0);

        // Profit Calculation
        BigDecimal grossProfit = totalSales.subtract(totalPurchases);
        BigDecimal netProfit = grossProfit.subtract(totalReturns);
        
        BigDecimal profitMargin = totalSales.compareTo(BigDecimal.ZERO) > 0
                ? netProfit.divide(totalSales, 4, RoundingMode.HALF_UP).multiply(BigDecimal.valueOf(100))
                : BigDecimal.ZERO;

        return ProfitLossDto.builder()
                .startDate(startDate)
                .endDate(endDate)
                .totalSales(totalSales)
                .totalPurchases(totalPurchases)
                .totalReturns(totalReturns)
                .grossProfit(grossProfit)
                .netProfit(netProfit)
                .profitMargin(profitMargin)
                .build();
    }

    public StockValuationDto getStockValuation() {
        UUID storeId = storeContext.getCurrentStoreId();

        Long totalMedicines = medicineRepository.count();
        Long totalUnits = medicineRepository.sumTotalUnitsByStoreId(storeId);
        Double totalStockValueAtPurchaseDouble = medicineRepository.sumStockValueAtPurchaseByStoreId(storeId);
        Double totalStockValueAtSaleDouble = medicineRepository.sumStockValueAtSaleByStoreId(storeId);
        
        BigDecimal totalStockValueAtPurchase = BigDecimal.valueOf(totalStockValueAtPurchaseDouble != null ? totalStockValueAtPurchaseDouble : 0.0);
        BigDecimal totalStockValueAtSale = BigDecimal.valueOf(totalStockValueAtSaleDouble != null ? totalStockValueAtSaleDouble : 0.0);

        BigDecimal potentialProfit = totalStockValueAtSale.subtract(totalStockValueAtPurchase);

        return StockValuationDto.builder()
                .totalMedicines(totalMedicines != null ? totalMedicines : 0L)
                .totalUnits(totalUnits != null ? totalUnits : 0L)
                .totalStockValueAtPurchase(totalStockValueAtPurchase)
                .totalStockValueAtSale(totalStockValueAtSale)
                .potentialProfit(potentialProfit)
                .build();
    }

    public DayEndReportDto getDayEndReport(LocalDate date) {
        UUID storeId = storeContext.getCurrentStoreId();
        LocalDateTime startDateTime = date.atStartOfDay();
        LocalDateTime endDateTime = date.plusDays(1).atStartOfDay();

        // Total bills and sales
        Long totalBills = billRepository.countBillsByStoreAndDateRange(storeId, startDateTime, endDateTime);
        Double totalSalesDouble = billRepository.getTotalSalesByStoreAndDateRange(storeId, startDateTime, endDateTime);
        BigDecimal totalSales = BigDecimal.valueOf(totalSalesDouble != null ? totalSalesDouble : 0.0);

        // Payment mode breakdown
        Double cashSalesDouble = billRepository.sumTotalAmountByStoreAndDateRangeAndPaymentMode(storeId, startDateTime, endDateTime, "CASH");
        Double upiSalesDouble = billRepository.sumTotalAmountByStoreAndDateRangeAndPaymentMode(storeId, startDateTime, endDateTime, "UPI");
        Double cardSalesDouble = billRepository.sumTotalAmountByStoreAndDateRangeAndPaymentMode(storeId, startDateTime, endDateTime, "CARD");
        Double creditSalesDouble = billRepository.sumTotalAmountByStoreAndDateRangeAndPaymentMode(storeId, startDateTime, endDateTime, "CREDIT");

        BigDecimal cashSales = BigDecimal.valueOf(cashSalesDouble != null ? cashSalesDouble : 0.0);
        BigDecimal upiSales = BigDecimal.valueOf(upiSalesDouble != null ? upiSalesDouble : 0.0);
        BigDecimal cardSales = BigDecimal.valueOf(cardSalesDouble != null ? cardSalesDouble : 0.0);
        BigDecimal creditSales = BigDecimal.valueOf(creditSalesDouble != null ? creditSalesDouble : 0.0);

        // Items sold
        Long totalItemsSold = billItemRepository.sumQuantityByStoreAndDateRange(storeId, startDateTime, endDateTime);

        // Returns
        Long totalReturns = returnRepository.countByStoreIdAndDateRange(storeId, startDateTime, endDateTime);
        Double totalReturnAmountDouble = returnRepository.sumTotalAmountByStoreAndDateRange(storeId, startDateTime, endDateTime);
        BigDecimal totalReturnAmount = BigDecimal.valueOf(totalReturnAmountDouble != null ? totalReturnAmountDouble : 0.0);

        // Payment mode breakdown map
        Map<String, Long> paymentModeBreakdown = new HashMap<>();
        paymentModeBreakdown.put("CASH", cashSales.longValue());
        paymentModeBreakdown.put("UPI", upiSales.longValue());
        paymentModeBreakdown.put("CARD", cardSales.longValue());
        paymentModeBreakdown.put("CREDIT", creditSales.longValue());

        return DayEndReportDto.builder()
                .date(date)
                .totalBills(totalBills)
                .totalSales(totalSales)
                .cashSales(cashSales)
                .upiSales(upiSales)
                .cardSales(cardSales)
                .creditSales(creditSales)
                .totalItemsSold(totalItemsSold != null ? totalItemsSold : 0L)
                .totalReturns(totalReturns != null ? totalReturns : 0L)
                .totalReturnAmount(totalReturnAmount)
                .paymentModeBreakdown(paymentModeBreakdown)
                .build();
    }
}

