package com.medicalstore.dto;

import com.medicalstore.enums.UnitType;
import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Data
public class MedicineDto {
    private UUID id;
    
    @NotBlank(message = "Barcode is required")
    private String barcode;
    
    @NotBlank(message = "Medicine name is required")
    private String name;
    
    @NotBlank(message = "Batch number is required")
    private String batchNo;
    
    @NotBlank(message = "Manufacturer is required")
    private String manufacturer;
    
    @NotNull(message = "Expiry date is required")
    private LocalDate expiryDate;
    
    @NotNull(message = "Purchase date is required")
    private LocalDate purchaseDate;
    
    @NotBlank(message = "Supplier is required")
    private String supplier;
    
    @NotNull(message = "Unit type is required")
    private UnitType unitType;
    
    @NotNull(message = "Total units is required")
    @Min(value = 0, message = "Total units must be non-negative")
    private Integer totalUnits;
    
    @NotNull(message = "Unit price is required")
    @DecimalMin(value = "0.0", message = "Unit price must be non-negative")
    private BigDecimal unitPrice;
    
    @NotBlank(message = "Location is required")
    private String location;
}

