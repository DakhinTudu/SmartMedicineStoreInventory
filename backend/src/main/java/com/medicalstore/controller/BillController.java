package com.medicalstore.controller;

import com.medicalstore.dto.BillResponse;
import com.medicalstore.dto.CreateBillRequest;
import com.medicalstore.service.BillService;
import com.medicalstore.service.PdfService;
import com.medicalstore.service.UpiQrService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/bills")
@RequiredArgsConstructor
public class BillController {

    private final BillService billService;
    private final PdfService pdfService;
    private final UpiQrService upiQrService;

    @PostMapping
    public ResponseEntity<BillResponse> createBill(@Valid @RequestBody CreateBillRequest request) {
        BillResponse bill = billService.createBill(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(bill);
    }

    @GetMapping("/{id}")
    public ResponseEntity<BillResponse> getBillById(@PathVariable UUID id) {
        BillResponse bill = billService.getBillById(id);
        return ResponseEntity.ok(bill);
    }

    @GetMapping
    public ResponseEntity<Page<BillResponse>> getAllBills(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<BillResponse> bills = billService.getAllBills(pageable);
        return ResponseEntity.ok(bills);
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<Resource> getBillPdf(@PathVariable UUID id) {
        BillResponse bill = billService.getBillById(id);
        Resource pdfResource = pdfService.generateInvoicePdf(bill);
        
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=invoice-" + bill.getBillNumber() + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdfResource);
    }

    @GetMapping("/upi-qr")
    public ResponseEntity<Resource> getUpiQrCode(
            @RequestParam Double amount,
            @RequestParam(required = false, defaultValue = "Payment") String note,
            @RequestParam(required = false) String transactionRef) {
        try {
            // Validate amount
            if (amount == null || amount <= 0) {
                return ResponseEntity.badRequest().build();
            }
            
            // Decode URL-encoded note if present (from query parameter)
            String decodedNote = note != null ? 
                java.net.URLDecoder.decode(note, java.nio.charset.StandardCharsets.UTF_8) : "Payment";
            
            // Decode transaction reference if present
            String decodedTransactionRef = transactionRef != null ? 
                java.net.URLDecoder.decode(transactionRef, java.nio.charset.StandardCharsets.UTF_8) : null;
            
            // Generate QR code from backend with transaction reference
            Resource qrResource = upiQrService.generateUpiQrCode(
                    java.math.BigDecimal.valueOf(amount),
                    decodedNote,
                    decodedTransactionRef
            );
            
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=upi-qr.png")
                    .header(HttpHeaders.CACHE_CONTROL, "no-cache, no-store, must-revalidate")
                    .header(HttpHeaders.PRAGMA, "no-cache")
                    .header(HttpHeaders.EXPIRES, "0")
                    .contentType(MediaType.IMAGE_PNG)
                    .body(qrResource);
        } catch (Exception e) {
            // Log error for debugging
            System.err.println("Error generating UPI QR code: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
}

