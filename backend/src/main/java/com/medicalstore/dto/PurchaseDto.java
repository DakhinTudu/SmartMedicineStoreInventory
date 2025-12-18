package com.medicalstore.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotEmpty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PurchaseDto {
    private UUID id;
    
    @NotNull(message = "Supplier ID is required")
    private UUID supplierId;
    
    private String supplierName;
    
    @NotBlank(message = "Purchase number is required")
    private String purchaseNumber;
    
    @NotNull(message = "Purchase date is required")
    private LocalDate purchaseDate;
    
    @NotNull(message = "Total amount is required")
    private BigDecimal totalAmount;
    
    private String paymentStatus;
    private String notes;
    private LocalDateTime createdAt;
    private UUID createdById;
    private String createdByUsername;
    
    @NotEmpty(message = "Purchase items are required")
    @Valid
    private List<PurchaseItemDto> items;
}

