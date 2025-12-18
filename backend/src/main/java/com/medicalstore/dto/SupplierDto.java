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
public class SupplierDto {
    private UUID id;
    
    @NotBlank(message = "Supplier name is required")
    private String name;
    
    private String contactPerson;
    private String phone;
    private String email;
    private String address;
    private String gstNumber;
    private LocalDateTime createdAt;
    
    // Statistics
    private Long totalPurchases;
    private Double totalPurchaseAmount;
}

