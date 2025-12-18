package com.medicalstore.service;

import com.medicalstore.dto.BillItemResponse;
import com.medicalstore.dto.BillResponse;
import com.medicalstore.dto.CreateBillRequest;
import com.medicalstore.entity.Bill;
import com.medicalstore.entity.BillItem;
import com.medicalstore.entity.Customer;
import com.medicalstore.entity.Medicine;
import com.medicalstore.entity.StockAudit;
import com.medicalstore.entity.Store;
import com.medicalstore.entity.User;
import com.medicalstore.enums.StockChangeType;
import com.medicalstore.exception.BadRequestException;
import com.medicalstore.exception.ResourceNotFoundException;
import com.medicalstore.repository.BillRepository;
import com.medicalstore.repository.CustomerRepository;
import com.medicalstore.repository.MedicineRepository;
import com.medicalstore.repository.StockAuditRepository;
import com.medicalstore.repository.StoreRepository;
import com.medicalstore.repository.UserRepository;
import com.medicalstore.security.StoreContext;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BillService {

    private final BillRepository billRepository;
    private final MedicineRepository medicineRepository;
    private final CustomerRepository customerRepository;
    private final StoreRepository storeRepository;
    private final UserRepository userRepository;
    private final StockAuditRepository stockAuditRepository;
    private final StoreContext storeContext;

    @Transactional
    public BillResponse createBill(CreateBillRequest request) {
        UUID storeId = storeContext.getCurrentStoreId();
        UUID userId = storeContext.getCurrentUserId();

        Store store = storeRepository.findById(storeId)
                .orElseThrow(() -> new ResourceNotFoundException("Store not found"));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        // Generate bill number
        String billNumber = generateBillNumber(storeId);

        // Get customer if provided
        Customer customer = null;
        if (request.getCustomerId() != null) {
            customer = customerRepository.findById(request.getCustomerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));
            if (!customer.getStore().getId().equals(storeId)) {
                throw new ResourceNotFoundException("Customer not found");
            }
        }

        // Validate payment mode
        String paymentMode = request.getPaymentMode();
        if (paymentMode == null || paymentMode.trim().isEmpty()) {
            paymentMode = "CASH";
        } else {
            paymentMode = paymentMode.toUpperCase();
            if (!paymentMode.matches("CASH|UPI|CARD|CREDIT")) {
                throw new BadRequestException("Invalid payment mode. Must be CASH, UPI, CARD, or CREDIT");
            }
        }

        // Create bill
        Bill bill = Bill.builder()
                .store(store)
                .customer(customer)
                .billNumber(billNumber)
                .totalAmount(BigDecimal.ZERO)
                .paymentMode(paymentMode)
                .notes(request.getNotes())
                .createdBy(user)
                .build();

        BigDecimal totalAmount = BigDecimal.ZERO;

        // Process each item
        for (var itemDto : request.getItems()) {
            Medicine medicine = medicineRepository.findById(itemDto.getMedicineId())
                    .orElseThrow(() -> new ResourceNotFoundException("Medicine not found: " + itemDto.getMedicineId()));

            // Verify store ownership
            if (!medicine.getStore().getId().equals(storeId)) {
                throw new BadRequestException("Medicine does not belong to this store");
            }

            // Check stock availability
            if (medicine.getTotalUnits() < itemDto.getQuantity()) {
                throw new BadRequestException("Insufficient stock for " + medicine.getName());
            }

            BigDecimal unitPrice = itemDto.getUnitPrice() != null ? itemDto.getUnitPrice() : medicine.getUnitPrice();
            BigDecimal subtotal = unitPrice.multiply(BigDecimal.valueOf(itemDto.getQuantity()));

            BillItem billItem = BillItem.builder()
                    .bill(bill)
                    .medicine(medicine)
                    .quantity(itemDto.getQuantity())
                    .unitPrice(unitPrice)
                    .subtotal(subtotal)
                    .build();

            bill.getItems().add(billItem);
            totalAmount = totalAmount.add(subtotal);

            // Update stock
            medicine.setTotalUnits(medicine.getTotalUnits() - itemDto.getQuantity());
            medicineRepository.save(medicine);

            // Create stock audit
            StockAudit audit = StockAudit.builder()
                    .medicine(medicine)
                    .changeType(StockChangeType.SALE)
                    .quantityChanged(-itemDto.getQuantity())
                    .build();
            stockAuditRepository.save(audit);
        }

        bill.setTotalAmount(totalAmount);
        bill = billRepository.save(bill);

        return toBillResponse(bill);
    }

    public BillResponse getBillById(UUID id) {
        UUID storeId = storeContext.getCurrentStoreId();
        Bill bill = billRepository.findByStoreIdAndId(storeId, id)
                .orElseThrow(() -> new ResourceNotFoundException("Bill not found"));
        return toBillResponse(bill);
    }

    public Page<BillResponse> getAllBills(Pageable pageable) {
        UUID storeId = storeContext.getCurrentStoreId();
        return billRepository.findByStoreId(storeId, pageable)
                .map(this::toBillResponse);
    }

    private String generateBillNumber(UUID storeId) {
        LocalDateTime now = LocalDateTime.now();
        String datePrefix = now.format(java.time.format.DateTimeFormatter.ofPattern("yyyyMMdd"));
        Long count = billRepository.countBillsByStoreAndDateRange(
                storeId,
                now.toLocalDate().atStartOfDay(),
                now.toLocalDate().plusDays(1).atStartOfDay()
        );
        return String.format("BILL-%s-%05d", datePrefix, count + 1);
    }

    private BillResponse toBillResponse(Bill bill) {
        List<BillItemResponse> items = bill.getItems().stream()
                .map(item -> BillItemResponse.builder()
                        .id(item.getId())
                        .medicineId(item.getMedicine().getId())
                        .medicineName(item.getMedicine().getName())
                        .barcode(item.getMedicine().getBarcode())
                        .quantity(item.getQuantity())
                        .unitPrice(item.getUnitPrice())
                        .subtotal(item.getSubtotal())
                        .build())
                .collect(Collectors.toList());

        return BillResponse.builder()
                .id(bill.getId())
                .billNumber(bill.getBillNumber())
                .createdAt(bill.getCreatedAt())
                .totalAmount(bill.getTotalAmount())
                .createdBy(bill.getCreatedBy().getUsername())
                .customerId(bill.getCustomer() != null ? bill.getCustomer().getId() : null)
                .customerName(bill.getCustomer() != null ? bill.getCustomer().getName() : null)
                .paymentMode(bill.getPaymentMode())
                .notes(bill.getNotes())
                .items(items)
                .build();
    }
}

