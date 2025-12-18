package com.medicalstore.dto;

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
public class StoreDto {
    private UUID id;
    private String name;
    private String address;
    private String gstNumber;
    private String upiId;
    private String receiverName;
    private String logoUrl;
    private String phone;
    private String email;
    private String primaryColor;
    private String secondaryColor;
    private LocalDateTime createdAt;
}

