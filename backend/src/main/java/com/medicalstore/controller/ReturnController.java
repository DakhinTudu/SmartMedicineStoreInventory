package com.medicalstore.controller;

import com.medicalstore.dto.ReturnDto;
import com.medicalstore.service.ReturnService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.UUID;

@RestController
@RequestMapping("/api/returns")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'PHARMACIST')")
public class ReturnController {

    private final ReturnService returnService;

    @GetMapping
    public ResponseEntity<Page<ReturnDto>> getAllReturns(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "returnDate"));
        
        Page<ReturnDto> returns;
        if (startDate != null && endDate != null) {
            returns = returnService.getReturnsByDateRange(startDate, endDate, pageable);
        } else {
            returns = returnService.getAllReturns(pageable);
        }
        
        return ResponseEntity.ok(returns);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ReturnDto> getReturnById(@PathVariable UUID id) {
        ReturnDto returnDto = returnService.getReturnById(id);
        return ResponseEntity.ok(returnDto);
    }

    @PostMapping
    public ResponseEntity<ReturnDto> createReturn(@Valid @RequestBody ReturnDto dto) {
        ReturnDto returnDto = returnService.createReturn(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(returnDto);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteReturn(@PathVariable UUID id) {
        returnService.deleteReturn(id);
        return ResponseEntity.noContent().build();
    }
}

