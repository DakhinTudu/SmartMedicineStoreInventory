package com.medicalstore.controller;

import com.medicalstore.dto.MedicineDto;
import com.medicalstore.service.MedicineService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/medicines")
@RequiredArgsConstructor
public class MedicineController {

    private final MedicineService medicineService;

    @PostMapping
    public ResponseEntity<MedicineDto> createMedicine(@Valid @RequestBody MedicineDto dto) {
        MedicineDto created = medicineService.createMedicine(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<MedicineDto> updateMedicine(
            @PathVariable UUID id,
            @Valid @RequestBody MedicineDto dto) {
        MedicineDto updated = medicineService.updateMedicine(id, dto);
        return ResponseEntity.ok(updated);
    }

    @GetMapping("/{id}")
    public ResponseEntity<MedicineDto> getMedicineById(@PathVariable UUID id) {
        MedicineDto medicine = medicineService.getMedicineById(id);
        return ResponseEntity.ok(medicine);
    }

    @GetMapping("/barcode/{barcode}")
    public ResponseEntity<MedicineDto> getMedicineByBarcode(@PathVariable String barcode) {
        // Decode URL-encoded barcode (handles special characters from scanners)
        String decodedBarcode = java.net.URLDecoder.decode(barcode, java.nio.charset.StandardCharsets.UTF_8);
        MedicineDto medicine = medicineService.getMedicineByBarcode(decodedBarcode);
        return ResponseEntity.ok(medicine);
    }

    @GetMapping
    public ResponseEntity<Page<MedicineDto>> getAllMedicines(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<MedicineDto> medicines = medicineService.getAllMedicines(pageable);
        return ResponseEntity.ok(medicines);
    }

    @GetMapping("/search")
    public ResponseEntity<Page<MedicineDto>> searchMedicines(
            @RequestParam String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<MedicineDto> medicines = medicineService.searchMedicines(q, pageable);
        return ResponseEntity.ok(medicines);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMedicine(@PathVariable UUID id) {
        medicineService.deleteMedicine(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/expiring")
    public ResponseEntity<Page<MedicineDto>> getExpiringMedicines(
            @RequestParam(defaultValue = "30") int days,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<MedicineDto> medicines = medicineService.getExpiringMedicines(days, pageable);
        return ResponseEntity.ok(medicines);
    }

    @GetMapping("/low-stock")
    public ResponseEntity<Page<MedicineDto>> getLowStockMedicines(
            @RequestParam(defaultValue = "5") int threshold,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<MedicineDto> medicines = medicineService.getLowStockMedicines(threshold, pageable);
        return ResponseEntity.ok(medicines);
    }

    @GetMapping("/expired")
    public ResponseEntity<Page<MedicineDto>> getExpiredMedicines(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<MedicineDto> medicines = medicineService.getExpiredMedicines(pageable);
        return ResponseEntity.ok(medicines);
    }

    @GetMapping("/wasted")
    public ResponseEntity<Page<MedicineDto>> getWastedMedicines(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<MedicineDto> medicines = medicineService.getWastedMedicines(pageable);
        return ResponseEntity.ok(medicines);
    }
}

