package com.medicalstore.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReturnDto {
    private UUID id;
    
    private UUID billId;
    private String billNumber;
    
    private String returnNumber;
    private LocalDateTime returnDate;
    private BigDecimal totalAmount;
    private String reason;
    
    private UUID createdById;
    private String createdByUsername;
    
    @NotEmpty(message = "Return items are required")
    @Valid
    private List<ReturnItemDto> items;
}

