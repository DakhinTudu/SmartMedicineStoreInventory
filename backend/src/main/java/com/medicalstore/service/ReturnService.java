package com.medicalstore.service;

import com.medicalstore.dto.ReturnDto;
import com.medicalstore.dto.ReturnItemDto;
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
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReturnService {

    private final ReturnRepository returnRepository;
    private final BillRepository billRepository;
    private final MedicineRepository medicineRepository;
    private final StoreRepository storeRepository;
    private final UserRepository userRepository;
    private final StockAuditRepository stockAuditRepository;
    private final StoreContext storeContext;

    public Page<ReturnDto> getAllReturns(Pageable pageable) {
        UUID storeId = storeContext.getCurrentStoreId();
        return returnRepository.findByStoreId(storeId, pageable)
                .map(this::mapToDto);
    }

    public Page<ReturnDto> getReturnsByDateRange(LocalDateTime startDate, LocalDateTime endDate, Pageable pageable) {
        UUID storeId = storeContext.getCurrentStoreId();
        return returnRepository.findByStoreIdAndReturnDateBetween(storeId, startDate, endDate, pageable)
                .map(this::mapToDto);
    }

    public ReturnDto getReturnById(UUID id) {
        UUID storeId = storeContext.getCurrentStoreId();
        Return returnEntity = returnRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Return not found"));
        
        if (!returnEntity.getStore().getId().equals(storeId)) {
            throw new ResourceNotFoundException("Return not found");
        }
        
        return mapToDto(returnEntity);
    }

    @Transactional
    public ReturnDto createReturn(ReturnDto dto) {
        UUID storeId = storeContext.getCurrentStoreId();
        UUID userId = storeContext.getCurrentUserId();

        Store store = storeRepository.findById(storeId)
                .orElseThrow(() -> new ResourceNotFoundException("Store not found"));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Bill bill = null;
        if (dto.getBillId() != null) {
            bill = billRepository.findByStoreIdAndId(storeId, dto.getBillId())
                    .orElseThrow(() -> new ResourceNotFoundException("Bill not found"));
        }

        // Generate return number if not provided
        String returnNumber = dto.getReturnNumber();
        if (returnNumber == null || returnNumber.trim().isEmpty()) {
            returnNumber = generateReturnNumber(storeId);
        } else {
            // Check if return number already exists
            if (returnRepository.findByStoreIdAndReturnNumber(storeId, returnNumber).isPresent()) {
                throw new BadRequestException("Return number already exists");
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

        Return returnEntity = Return.builder()
                .store(store)
                .bill(bill)
                .returnNumber(returnNumber)
                .totalAmount(totalAmount)
                .reason(dto.getReason())
                .createdBy(user)
                .build();

        // Create return items and update stock
        List<ReturnItem> items = dto.getItems().stream()
                .map(itemDto -> {
                    Medicine medicine = medicineRepository.findById(itemDto.getMedicineId())
                            .orElseThrow(() -> new ResourceNotFoundException(
                                "Medicine not found: " + itemDto.getMedicineId()));

                    if (!medicine.getStore().getId().equals(storeId)) {
                        throw new ResourceNotFoundException("Medicine not found");
                    }

                    // Update medicine stock (add back returned items)
                    medicine.setTotalUnits(medicine.getTotalUnits() + itemDto.getQuantity());
                    medicineRepository.save(medicine);

                    // Create stock audit
                    StockAudit audit = StockAudit.builder()
                            .medicine(medicine)
                            .changeType(StockChangeType.ADJUSTMENT)
                            .quantityChanged(itemDto.getQuantity())
                            .build();
                    stockAuditRepository.save(audit);

                    // Create return item
                    ReturnItem returnItem = ReturnItem.builder()
                            .returnEntity(returnEntity)
                            .medicine(medicine)
                            .quantity(itemDto.getQuantity())
                            .unitPrice(itemDto.getUnitPrice())
                            .subtotal(itemDto.getSubtotal())
                            .build();
                    return returnItem;
                })
                .collect(Collectors.toList());

        returnEntity.setItems(items);
        Return savedReturn = returnRepository.save(returnEntity);
        
        log.info("Created return: {} with {} items", returnNumber, items.size());
        return mapToDto(savedReturn);
    }

    @Transactional
    public void deleteReturn(UUID id) {
        UUID storeId = storeContext.getCurrentStoreId();
        Return returnEntity = returnRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Return not found"));
        
        if (!returnEntity.getStore().getId().equals(storeId)) {
            throw new ResourceNotFoundException("Return not found");
        }

        // Reverse stock changes
        for (ReturnItem item : returnEntity.getItems()) {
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

        returnRepository.delete(returnEntity);
        log.info("Deleted return: {}", returnEntity.getReturnNumber());
    }

    private String generateReturnNumber(UUID storeId) {
        String datePrefix = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        Long count = returnRepository.count() + 1;
        return "RET-" + datePrefix + "-" + String.format("%04d", count);
    }

    private ReturnDto mapToDto(Return returnEntity) {
        return ReturnDto.builder()
                .id(returnEntity.getId())
                .billId(returnEntity.getBill() != null ? returnEntity.getBill().getId() : null)
                .billNumber(returnEntity.getBill() != null ? returnEntity.getBill().getBillNumber() : null)
                .returnNumber(returnEntity.getReturnNumber())
                .returnDate(returnEntity.getReturnDate())
                .totalAmount(returnEntity.getTotalAmount())
                .reason(returnEntity.getReason())
                .createdById(returnEntity.getCreatedBy().getId())
                .createdByUsername(returnEntity.getCreatedBy().getUsername())
                .items(returnEntity.getItems().stream()
                        .map(item -> {
                            ReturnItemDto dto = new ReturnItemDto();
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

