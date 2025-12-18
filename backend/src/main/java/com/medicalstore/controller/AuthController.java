package com.medicalstore.controller;

import com.medicalstore.dto.AuthResponse;
import com.medicalstore.dto.LoginRequest;
import com.medicalstore.dto.RegisterStoreRequest;
import com.medicalstore.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterStoreRequest request) {
        AuthResponse response = authService.registerStore(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}

