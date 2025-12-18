package com.medicalstore.service;

import com.medicalstore.dto.SupplierDto;
import com.medicalstore.entity.Supplier;
import com.medicalstore.entity.Store;
import com.medicalstore.exception.ResourceNotFoundException;
import com.medicalstore.repository.PurchaseRepository;
import com.medicalstore.repository.SupplierRepository;
import com.medicalstore.repository.StoreRepository;
import com.medicalstore.security.StoreContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class SupplierService {

    private final SupplierRepository supplierRepository;
    private final PurchaseRepository purchaseRepository;
    private final StoreRepository storeRepository;
    private final StoreContext storeContext;

    public Page<SupplierDto> getAllSuppliers(Pageable pageable) {
        UUID storeId = storeContext.getCurrentStoreId();
        return supplierRepository.findByStoreId(storeId, pageable)
                .map(this::mapToDto);
    }

    public Page<SupplierDto> searchSuppliers(String search, Pageable pageable) {
        UUID storeId = storeContext.getCurrentStoreId();
        return supplierRepository.searchByStoreId(storeId, search, pageable)
                .map(this::mapToDto);
    }

    public SupplierDto getSupplierById(UUID id) {
        UUID storeId = storeContext.getCurrentStoreId();
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found"));
        
        if (!supplier.getStore().getId().equals(storeId)) {
            throw new ResourceNotFoundException("Supplier not found");
        }
        
        return mapToDto(supplier);
    }

    @Transactional
    public SupplierDto createSupplier(SupplierDto dto) {
        UUID storeId = storeContext.getCurrentStoreId();
        Store store = storeRepository.findById(storeId)
                .orElseThrow(() -> new ResourceNotFoundException("Store not found"));
        
        Supplier supplier = Supplier.builder()
                .store(store)
                .name(dto.getName().trim())
                .contactPerson(dto.getContactPerson() != null ? dto.getContactPerson().trim() : null)
                .phone(dto.getPhone() != null ? dto.getPhone().trim() : null)
                .email(dto.getEmail() != null ? dto.getEmail().trim() : null)
                .address(dto.getAddress() != null ? dto.getAddress().trim() : null)
                .gstNumber(dto.getGstNumber() != null ? dto.getGstNumber().trim() : null)
                .build();
        
        supplier = supplierRepository.save(supplier);
        log.info("Created supplier: {}", supplier.getName());
        return mapToDto(supplier);
    }

    @Transactional
    public SupplierDto updateSupplier(UUID id, SupplierDto dto) {
        UUID storeId = storeContext.getCurrentStoreId();
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found"));
        
        if (!supplier.getStore().getId().equals(storeId)) {
            throw new ResourceNotFoundException("Supplier not found");
        }
        
        if (dto.getName() != null && !dto.getName().trim().isEmpty()) {
            supplier.setName(dto.getName().trim());
        }
        if (dto.getContactPerson() != null) {
            supplier.setContactPerson(dto.getContactPerson().trim().isEmpty() ? null : dto.getContactPerson().trim());
        }
        if (dto.getPhone() != null) {
            supplier.setPhone(dto.getPhone().trim().isEmpty() ? null : dto.getPhone().trim());
        }
        if (dto.getEmail() != null) {
            supplier.setEmail(dto.getEmail().trim().isEmpty() ? null : dto.getEmail().trim());
        }
        if (dto.getAddress() != null) {
            supplier.setAddress(dto.getAddress().trim().isEmpty() ? null : dto.getAddress().trim());
        }
        if (dto.getGstNumber() != null) {
            supplier.setGstNumber(dto.getGstNumber().trim().isEmpty() ? null : dto.getGstNumber().trim());
        }
        
        supplier = supplierRepository.save(supplier);
        log.info("Updated supplier: {}", supplier.getName());
        return mapToDto(supplier);
    }

    @Transactional
    public void deleteSupplier(UUID id) {
        UUID storeId = storeContext.getCurrentStoreId();
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found"));
        
        if (!supplier.getStore().getId().equals(storeId)) {
            throw new ResourceNotFoundException("Supplier not found");
        }
        
        // Check if supplier has purchases
        Long purchaseCount = purchaseRepository.countBySupplierId(id);
        if (purchaseCount > 0) {
            throw new com.medicalstore.exception.BadRequestException(
                "Cannot delete supplier with existing purchases. Delete purchases first.");
        }
        
        supplierRepository.delete(supplier);
        log.info("Deleted supplier: {}", supplier.getName());
    }

    private SupplierDto mapToDto(Supplier supplier) {
        // Calculate statistics
        Long totalPurchases = purchaseRepository.countBySupplierId(supplier.getId());
        Double totalPurchaseAmount = purchaseRepository.sumTotalAmountBySupplierId(supplier.getId());
        
        return SupplierDto.builder()
                .id(supplier.getId())
                .name(supplier.getName())
                .contactPerson(supplier.getContactPerson())
                .phone(supplier.getPhone())
                .email(supplier.getEmail())
                .address(supplier.getAddress())
                .gstNumber(supplier.getGstNumber())
                .createdAt(supplier.getCreatedAt())
                .totalPurchases(totalPurchases != null ? totalPurchases : 0L)
                .totalPurchaseAmount(totalPurchaseAmount != null ? totalPurchaseAmount : 0.0)
                .build();
    }
}

