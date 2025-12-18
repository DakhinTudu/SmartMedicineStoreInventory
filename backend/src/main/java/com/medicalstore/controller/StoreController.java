package com.medicalstore.controller;

import com.medicalstore.dto.AuthResponse;
import com.medicalstore.dto.RegisterStoreRequest;
import com.medicalstore.dto.StoreDto;
import com.medicalstore.dto.UpdateStoreRequest;
import com.medicalstore.service.AuthService;
import com.medicalstore.service.StoreService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/stores")
@RequiredArgsConstructor
public class StoreController {

    private final AuthService authService;
    private final StoreService storeService;

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> registerStore(@Valid @RequestBody RegisterStoreRequest request) {
        AuthResponse response = authService.registerStore(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/current")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'PHARMACIST')")
    public ResponseEntity<StoreDto> getCurrentStore() {
        StoreDto store = storeService.getCurrentStore();
        return ResponseEntity.ok(store);
    }

    @PutMapping("/current")
    @PreAuthorize("hasRole('ADMIN') or hasRole('MANAGER')")
    public ResponseEntity<StoreDto> updateStore(@Valid @RequestBody UpdateStoreRequest request) {
        StoreDto store = storeService.updateStore(request);
        return ResponseEntity.ok(store);
    }
}

