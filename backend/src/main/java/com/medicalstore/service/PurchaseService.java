package com.medicalstore.service;

import com.medicalstore.dto.PurchaseDto;
import com.medicalstore.dto.PurchaseItemDto;
import com.medicalstore.entity.*;
import com.medicalstore.enums.StockChangeType;
import com.medicalstore.exception.BadRequestException;
import com.medicalstore.exception.ResourceNotFoundException;
import com.medicalstore.repository.*;
import com.medicalstore.security.StoreContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class PurchaseService {

    private final PurchaseRepository purchaseRepository;
    private final SupplierRepository supplierRepository;
    private final MedicineRepository medicineRepository;
    private final StoreRepository storeRepository;
    private final UserRepository userRepository;
    private final StockAuditRepository stockAuditRepository;
    private final StoreContext storeContext;

    public Page<PurchaseDto> getAllPurchases(Pageable pageable) {
        UUID storeId = storeContext.getCurrentStoreId();
        return purchaseRepository.findByStoreId(storeId, pageable)
                .map(this::mapToDto);
    }

    public Page<PurchaseDto> getPurchasesByDateRange(LocalDate startDate, LocalDate endDate, Pageable pageable) {
        UUID storeId = storeContext.getCurrentStoreId();
        return purchaseRepository.findByStoreIdAndPurchaseDateBetween(storeId, startDate, endDate, pageable)
                .map(this::mapToDto);
    }

    public PurchaseDto getPurchaseById(UUID id) {
        UUID storeId = storeContext.getCurrentStoreId();
        Purchase purchase = purchaseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase not found"));
        
        if (!purchase.getStore().getId().equals(storeId)) {
            throw new ResourceNotFoundException("Purchase not found");
        }
        
        return mapToDto(purchase);
    }

    @Transactional
    public PurchaseDto createPurchase(PurchaseDto dto) {
        UUID storeId = storeContext.getCurrentStoreId();
        UUID userId = storeContext.getCurrentUserId();

        Store store = storeRepository.findById(storeId)
                .orElseThrow(() -> new ResourceNotFoundException("Store not found"));
        
        Supplier supplier = supplierRepository.findById(dto.getSupplierId())
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found"));
        
        if (!supplier.getStore().getId().equals(storeId)) {
            throw new ResourceNotFoundException("Supplier not found");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        // Generate purchase number if not provided
        String purchaseNumber = dto.getPurchaseNumber();
        if (purchaseNumber == null || purchaseNumber.trim().isEmpty()) {
            purchaseNumber = generatePurchaseNumber(storeId);
        } else {
            // Check if purchase number already exists
            if (purchaseRepository.findByStoreIdAndPurchaseNumber(storeId, purchaseNumber).isPresent()) {
                throw new BadRequestException("Purchase number already exists");
            }
        }

        // Calculate total amount
        BigDecimal totalAmount = dto.getItems().stream()
                .map(item -> {
                    BigDecimal price = item.getUnitPrice() != null ? item.getUnitPrice() : BigDecimal.ZERO;
                    BigDecimal qty = BigDecimal.valueOf(item.getQuantity());
                    BigDecimal subtotal = price.multiply(qty);
                    item.setSubtotal(subtotal);
                    return subtotal;
                })
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Purchase purchase = Purchase.builder()
                .store(store)
                .supplier(supplier)
                .purchaseNumber(purchaseNumber)
                .purchaseDate(dto.getPurchaseDate())
                .totalAmount(totalAmount)
                .paymentStatus(dto.getPaymentStatus() != null ? dto.getPaymentStatus() : "PENDING")
                .notes(dto.getNotes())
                .createdBy(user)
                .build();

        // Create purchase items and update stock
        List<PurchaseItem> items = dto.getItems().stream()
                .map(itemDto -> {
                    Medicine medicine = medicineRepository.findById(itemDto.getMedicineId())
                            .orElseThrow(() -> new ResourceNotFoundException(
                                "Medicine not found: " + itemDto.getMedicineId()));

                    if (!medicine.getStore().getId().equals(storeId)) {
                        throw new ResourceNotFoundException("Medicine not found");
                    }

                    // Update medicine stock
                    medicine.setTotalUnits(medicine.getTotalUnits() + itemDto.getQuantity());
                    
                    // Update purchase price if provided
                    if (itemDto.getUnitPrice() != null) {
                        medicine.setPurchasePrice(itemDto.getUnitPrice());
                    }
                    
                    medicineRepository.save(medicine);

                    // Create stock audit
                    StockAudit audit = StockAudit.builder()
                            .medicine(medicine)
                            .changeType(StockChangeType.PURCHASE)
                            .quantityChanged(itemDto.getQuantity())
                            .build();
                    stockAuditRepository.save(audit);

                    // Create purchase item
                    return PurchaseItem.builder()
                            .purchase(purchase)
                            .medicine(medicine)
                            .quantity(itemDto.getQuantity())
                            .unitPrice(itemDto.getUnitPrice())
                            .subtotal(itemDto.getSubtotal())
                            .build();
                })
                .collect(Collectors.toList());

        purchase.setItems(items);
        Purchase savedPurchase = purchaseRepository.save(purchase);
        
        log.info("Created purchase: {} with {} items", purchaseNumber, items.size());
        return mapToDto(savedPurchase);
    }

    @Transactional
    public void deletePurchase(UUID id) {
        UUID storeId = storeContext.getCurrentStoreId();
        Purchase purchase = purchaseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase not found"));
        
        if (!purchase.getStore().getId().equals(storeId)) {
            throw new ResourceNotFoundException("Purchase not found");
        }

        // Reverse stock changes
        for (PurchaseItem item : purchase.getItems()) {
            Medicine medicine = item.getMedicine();
            if (medicine.getTotalUnits() >= item.getQuantity()) {
                medicine.setTotalUnits(medicine.getTotalUnits() - item.getQuantity());
                medicineRepository.save(medicine);

                // Create reverse stock audit
                StockAudit audit = StockAudit.builder()
                        .medicine(medicine)
                        .changeType(StockChangeType.ADJUSTMENT)
                        .quantityChanged(-item.getQuantity())
                        .build();
                stockAuditRepository.save(audit);
            }
        }

        purchaseRepository.delete(purchase);
        log.info("Deleted purchase: {}", purchase.getPurchaseNumber());
    }

    private String generatePurchaseNumber(UUID storeId) {
        String datePrefix = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        Long count = purchaseRepository.count() + 1;
        return "PUR-" + datePrefix + "-" + String.format("%04d", count);
    }

    private PurchaseDto mapToDto(Purchase purchase) {
        return PurchaseDto.builder()
                .id(purchase.getId())
                .supplierId(purchase.getSupplier().getId())
                .supplierName(purchase.getSupplier().getName())
                .purchaseNumber(purchase.getPurchaseNumber())
                .purchaseDate(purchase.getPurchaseDate())
                .totalAmount(purchase.getTotalAmount())
                .paymentStatus(purchase.getPaymentStatus())
                .notes(purchase.getNotes())
                .createdAt(purchase.getCreatedAt())
                .createdById(purchase.getCreatedBy().getId())
                .createdByUsername(purchase.getCreatedBy().getUsername())
                .items(purchase.getItems().stream()
                        .map(item -> {
                            PurchaseItemDto dto = new PurchaseItemDto();
                            dto.setMedicineId(item.getMedicine().getId());
                            dto.setQuantity(item.getQuantity());
                            dto.setUnitPrice(item.getUnitPrice());
                            dto.setSubtotal(item.getSubtotal());
                            return dto;
                        })
                        .collect(Collectors.toList()))
                .build();
    }
}

