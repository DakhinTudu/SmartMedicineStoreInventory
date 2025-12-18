package com.medicalstore.service;

import com.medicalstore.dto.MedicineDto;
import com.medicalstore.entity.Medicine;
import com.medicalstore.entity.Store;
import com.medicalstore.exception.BadRequestException;
import com.medicalstore.exception.ResourceNotFoundException;
import com.medicalstore.repository.MedicineRepository;
import com.medicalstore.repository.StoreRepository;
import com.medicalstore.security.StoreContext;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class MedicineService {

    private final MedicineRepository medicineRepository;
    private final StoreRepository storeRepository;
    private final StoreContext storeContext;

    @Transactional
    public MedicineDto createMedicine(MedicineDto dto) {
        UUID storeId = storeContext.getCurrentStoreId();
        Store store = storeRepository.findById(storeId)
                .orElseThrow(() -> new ResourceNotFoundException("Store not found"));

        // Check if barcode already exists for this store
        if (medicineRepository.findByStoreIdAndBarcode(storeId, dto.getBarcode()).isPresent()) {
            throw new BadRequestException("Medicine with this barcode already exists");
        }

        Medicine medicine = Medicine.builder()
                .store(store)
                .barcode(dto.getBarcode())
                .name(dto.getName())
                .batchNo(dto.getBatchNo())
                .manufacturer(dto.getManufacturer())
                .expiryDate(dto.getExpiryDate())
                .purchaseDate(dto.getPurchaseDate())
                .supplier(dto.getSupplier())
                .unitType(dto.getUnitType())
                .totalUnits(dto.getTotalUnits())
                .unitPrice(dto.getUnitPrice())
                .location(dto.getLocation())
                .build();

        medicine = medicineRepository.save(medicine);
        return toDto(medicine);
    }

    @Transactional
    public MedicineDto updateMedicine(UUID id, MedicineDto dto) {
        UUID storeId = storeContext.getCurrentStoreId();
        Medicine medicine = medicineRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Medicine not found"));

        if (!medicine.getStore().getId().equals(storeId)) {
            throw new ResourceNotFoundException("Medicine not found");
        }

        // Check if barcode is being changed and if new barcode already exists
        if (!medicine.getBarcode().equals(dto.getBarcode())) {
            if (medicineRepository.findByStoreIdAndBarcode(storeId, dto.getBarcode()).isPresent()) {
                throw new BadRequestException("Barcode already exists for another medicine");
            }
        }

        medicine.setBarcode(dto.getBarcode());
        medicine.setName(dto.getName());
        medicine.setBatchNo(dto.getBatchNo());
        medicine.setManufacturer(dto.getManufacturer());
        medicine.setExpiryDate(dto.getExpiryDate());
        medicine.setPurchaseDate(dto.getPurchaseDate());
        medicine.setSupplier(dto.getSupplier());
        medicine.setUnitType(dto.getUnitType());
        medicine.setTotalUnits(dto.getTotalUnits());
        medicine.setUnitPrice(dto.getUnitPrice());
        medicine.setLocation(dto.getLocation());

        medicine = medicineRepository.save(medicine);
        return toDto(medicine);
    }

    public MedicineDto getMedicineById(UUID id) {
        UUID storeId = storeContext.getCurrentStoreId();
        Medicine medicine = medicineRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Medicine not found"));

        if (!medicine.getStore().getId().equals(storeId)) {
            throw new ResourceNotFoundException("Medicine not found");
        }

        return toDto(medicine);
    }

    public MedicineDto getMedicineByBarcode(String barcode) {
        if (barcode == null || barcode.trim().isEmpty()) {
            throw new BadRequestException("Barcode cannot be empty");
        }
        
        // Trim and normalize barcode (handle scanner input)
        String normalizedBarcode = barcode.trim();
        
        UUID storeId = storeContext.getCurrentStoreId();
        Medicine medicine = medicineRepository.findByStoreIdAndBarcode(storeId, normalizedBarcode)
                .orElseThrow(() -> new ResourceNotFoundException("Medicine not found with barcode: " + normalizedBarcode));
        
        // Check if medicine is in stock
        if (medicine.getTotalUnits() <= 0) {
            throw new BadRequestException("Medicine is out of stock");
        }
        
        return toDto(medicine);
    }

    public Page<MedicineDto> getAllMedicines(Pageable pageable) {
        UUID storeId = storeContext.getCurrentStoreId();
        return medicineRepository.findByStoreId(storeId, pageable)
                .map(this::toDto);
    }

    public Page<MedicineDto> searchMedicines(String searchTerm, Pageable pageable) {
        UUID storeId = storeContext.getCurrentStoreId();
        return medicineRepository.searchByStoreId(storeId, searchTerm, pageable)
                .map(this::toDto);
    }

    @Transactional
    public void deleteMedicine(UUID id) {
        UUID storeId = storeContext.getCurrentStoreId();
        Medicine medicine = medicineRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Medicine not found"));

        if (!medicine.getStore().getId().equals(storeId)) {
            throw new ResourceNotFoundException("Medicine not found");
        }

        medicineRepository.delete(medicine);
    }

    public Page<MedicineDto> getExpiringMedicines(int days, Pageable pageable) {
        UUID storeId = storeContext.getCurrentStoreId();
        LocalDate today = LocalDate.now();
        LocalDate expiryDate = today.plusDays(days);
        return medicineRepository.findExpiringMedicines(storeId, today, expiryDate, pageable)
                .map(this::toDto);
    }

    public Page<MedicineDto> getLowStockMedicines(int threshold, Pageable pageable) {
        UUID storeId = storeContext.getCurrentStoreId();
        return medicineRepository.findLowStockMedicines(storeId, threshold, pageable)
                .map(this::toDto);
    }

    public Page<MedicineDto> getExpiredMedicines(Pageable pageable) {
        UUID storeId = storeContext.getCurrentStoreId();
        LocalDate today = LocalDate.now();
        return medicineRepository.findExpiredMedicines(storeId, today, pageable)
                .map(this::toDto);
    }

    public Page<MedicineDto> getWastedMedicines(Pageable pageable) {
        UUID storeId = storeContext.getCurrentStoreId();
        LocalDate today = LocalDate.now();
        return medicineRepository.findWastedMedicines(storeId, today, pageable)
                .map(this::toDto);
    }

    @Transactional
    public void updateStock(UUID medicineId, Integer quantityChange) {
        UUID storeId = storeContext.getCurrentStoreId();
        Medicine medicine = medicineRepository.findById(medicineId)
                .orElseThrow(() -> new ResourceNotFoundException("Medicine not found"));

        if (!medicine.getStore().getId().equals(storeId)) {
            throw new ResourceNotFoundException("Medicine not found");
        }

        int newStock = medicine.getTotalUnits() + quantityChange;
        if (newStock < 0) {
            throw new BadRequestException("Insufficient stock");
        }

        medicine.setTotalUnits(newStock);
        medicineRepository.save(medicine);
    }

    private MedicineDto toDto(Medicine medicine) {
        MedicineDto dto = new MedicineDto();
        dto.setId(medicine.getId());
        dto.setBarcode(medicine.getBarcode());
        dto.setName(medicine.getName());
        dto.setBatchNo(medicine.getBatchNo());
        dto.setManufacturer(medicine.getManufacturer());
        dto.setExpiryDate(medicine.getExpiryDate());
        dto.setPurchaseDate(medicine.getPurchaseDate());
        dto.setSupplier(medicine.getSupplier());
        dto.setUnitType(medicine.getUnitType());
        dto.setTotalUnits(medicine.getTotalUnits());
        dto.setUnitPrice(medicine.getUnitPrice());
        dto.setLocation(medicine.getLocation());
        return dto;
    }
}

