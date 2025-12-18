package com.medicalstore.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class RegisterStoreRequest {
    @NotBlank(message = "Store name is required")
    private String storeName;
    
    @NotBlank(message = "Address is required")
    private String address;
    
    private String gstNumber;
    
    @NotBlank(message = "Admin username is required")
    private String adminUsername;
    
    @NotBlank(message = "Admin password is required")
    private String adminPassword;
}

