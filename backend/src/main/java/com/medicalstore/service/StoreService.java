package com.medicalstore.service;

import com.medicalstore.dto.StoreDto;
import com.medicalstore.dto.UpdateStoreRequest;
import com.medicalstore.entity.Store;
import com.medicalstore.exception.ResourceNotFoundException;
import com.medicalstore.repository.StoreRepository;
import com.medicalstore.security.StoreContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class StoreService {

    private final StoreRepository storeRepository;
    private final StoreContext storeContext;

    public StoreDto getCurrentStore() {
        UUID storeId = storeContext.getCurrentStoreId();
        Store store = storeRepository.findById(storeId)
                .orElseThrow(() -> new ResourceNotFoundException("Store not found"));
        return mapToDto(store);
    }

    @Transactional
    public StoreDto updateStore(UpdateStoreRequest request) {
        UUID storeId = storeContext.getCurrentStoreId();
        Store store = storeRepository.findById(storeId)
                .orElseThrow(() -> new ResourceNotFoundException("Store not found"));

        // Update fields if provided
        if (request.getName() != null && !request.getName().trim().isEmpty()) {
            store.setName(request.getName().trim());
        }
        if (request.getAddress() != null && !request.getAddress().trim().isEmpty()) {
            store.setAddress(request.getAddress().trim());
        }
        if (request.getGstNumber() != null) {
            store.setGstNumber(request.getGstNumber().trim().isEmpty() ? null : request.getGstNumber().trim());
        }
        if (request.getUpiId() != null) {
            store.setUpiId(request.getUpiId().trim().isEmpty() ? null : request.getUpiId().trim());
        }
        if (request.getReceiverName() != null) {
            store.setReceiverName(request.getReceiverName().trim().isEmpty() ? null : request.getReceiverName().trim());
        }
        if (request.getLogoUrl() != null) {
            store.setLogoUrl(request.getLogoUrl().trim().isEmpty() ? null : request.getLogoUrl().trim());
        }
        if (request.getPhone() != null) {
            store.setPhone(request.getPhone().trim().isEmpty() ? null : request.getPhone().trim());
        }
        if (request.getEmail() != null) {
            store.setEmail(request.getEmail().trim().isEmpty() ? null : request.getEmail().trim());
        }
        if (request.getPrimaryColor() != null) {
            store.setPrimaryColor(request.getPrimaryColor().trim().isEmpty() ? null : request.getPrimaryColor().trim());
        }
        if (request.getSecondaryColor() != null) {
            store.setSecondaryColor(request.getSecondaryColor().trim().isEmpty() ? null : request.getSecondaryColor().trim());
        }

        store = storeRepository.save(store);
        log.info("Store updated: {}", store.getName());
        return mapToDto(store);
    }

    private StoreDto mapToDto(Store store) {
        return StoreDto.builder()
                .id(store.getId())
                .name(store.getName())
                .address(store.getAddress())
                .gstNumber(store.getGstNumber())
                .upiId(store.getUpiId())
                .receiverName(store.getReceiverName())
                .logoUrl(store.getLogoUrl())
                .phone(store.getPhone())
                .email(store.getEmail())
                .primaryColor(store.getPrimaryColor())
                .secondaryColor(store.getSecondaryColor())
                .createdAt(store.getCreatedAt())
                .build();
    }
}

