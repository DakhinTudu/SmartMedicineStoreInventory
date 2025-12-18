package com.medicalstore.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CustomerDto {
    private UUID id;
    
    @NotBlank(message = "Customer name is required")
    private String name;
    
    private String phone;
    private String email;
    private String address;
    private LocalDateTime createdAt;
    
    // Statistics
    private Long totalPurchases;
    private Double totalSpent;
}

