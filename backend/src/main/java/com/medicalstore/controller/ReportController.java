package com.medicalstore.controller;

import com.medicalstore.dto.DashboardStatsDto;
import com.medicalstore.dto.DayEndReportDto;
import com.medicalstore.dto.GstReportDto;
import com.medicalstore.dto.MedicineDto;
import com.medicalstore.dto.ProfitLossDto;
import com.medicalstore.dto.SalesReportDto;
import com.medicalstore.dto.StockValuationDto;
import com.medicalstore.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    @GetMapping("/sales")
    public ResponseEntity<SalesReportDto> getSalesReport(
            @RequestParam(required = false) LocalDate startDate,
            @RequestParam(required = false) LocalDate endDate) {
        if (startDate == null) {
            startDate = LocalDate.now().minusMonths(1);
        }
        if (endDate == null) {
            endDate = LocalDate.now();
        }
        SalesReportDto report = reportService.getSalesReport(startDate, endDate);
        return ResponseEntity.ok(report);
    }

    @GetMapping("/dashboard")
    public ResponseEntity<DashboardStatsDto> getDashboardStats() {
        DashboardStatsDto stats = reportService.getDashboardStats();
        return ResponseEntity.ok(stats);
    }

    @GetMapping("/top-selling")
    public ResponseEntity<Page<Object[]>> getTopSellingMedicines(
            @RequestParam(required = false) LocalDate startDate,
            @RequestParam(required = false) LocalDate endDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        if (startDate == null) {
            startDate = LocalDate.now().minusMonths(1);
        }
        if (endDate == null) {
            endDate = LocalDate.now();
        }
        Pageable pageable = PageRequest.of(page, size);
        Page<Object[]> results = reportService.getTopSellingMedicines(startDate, endDate, pageable);
        return ResponseEntity.ok(results);
    }

    @GetMapping("/least-selling")
    public ResponseEntity<Page<Object[]>> getLeastSellingMedicines(
            @RequestParam(required = false) LocalDate startDate,
            @RequestParam(required = false) LocalDate endDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        if (startDate == null) {
            startDate = LocalDate.now().minusMonths(1);
        }
        if (endDate == null) {
            endDate = LocalDate.now();
        }
        Pageable pageable = PageRequest.of(page, size);
        Page<Object[]> results = reportService.getLeastSellingMedicines(startDate, endDate, pageable);
        return ResponseEntity.ok(results);
    }

    @GetMapping("/expired")
    public ResponseEntity<Page<MedicineDto>> getExpiredMedicines(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<MedicineDto> medicines = reportService.getExpiredMedicines(pageable);
        return ResponseEntity.ok(medicines);
    }

    @GetMapping("/wasted")
    public ResponseEntity<Page<MedicineDto>> getWastedMedicines(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<MedicineDto> medicines = reportService.getWastedMedicines(pageable);
        return ResponseEntity.ok(medicines);
    }

    @GetMapping("/gst")
    public ResponseEntity<GstReportDto> getGstReport(
            @RequestParam(required = false) LocalDate startDate,
            @RequestParam(required = false) LocalDate endDate) {
        if (startDate == null) {
            startDate = LocalDate.now().withDayOfMonth(1); // Start of current month
        }
        if (endDate == null) {
            endDate = LocalDate.now();
        }
        GstReportDto report = reportService.getGstReport(startDate, endDate);
        return ResponseEntity.ok(report);
    }

    @GetMapping("/profit-loss")
    public ResponseEntity<ProfitLossDto> getProfitLossReport(
            @RequestParam(required = false) LocalDate startDate,
            @RequestParam(required = false) LocalDate endDate) {
        if (startDate == null) {
            startDate = LocalDate.now().withDayOfMonth(1); // Start of current month
        }
        if (endDate == null) {
            endDate = LocalDate.now();
        }
        ProfitLossDto report = reportService.getProfitLossReport(startDate, endDate);
        return ResponseEntity.ok(report);
    }

    @GetMapping("/stock-valuation")
    public ResponseEntity<StockValuationDto> getStockValuation() {
        StockValuationDto valuation = reportService.getStockValuation();
        return ResponseEntity.ok(valuation);
    }

    @GetMapping("/day-end")
    public ResponseEntity<DayEndReportDto> getDayEndReport(
            @RequestParam(required = false) LocalDate date) {
        if (date == null) {
            date = LocalDate.now();
        }
        DayEndReportDto report = reportService.getDayEndReport(date);
        return ResponseEntity.ok(report);
    }
}

