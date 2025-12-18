package com.medicalstore.service;

import com.medicalstore.dto.CustomerDto;
import com.medicalstore.entity.Customer;
import com.medicalstore.entity.Store;
import com.medicalstore.exception.BadRequestException;
import com.medicalstore.exception.ResourceNotFoundException;
import com.medicalstore.repository.BillRepository;
import com.medicalstore.repository.CustomerRepository;
import com.medicalstore.repository.StoreRepository;
import com.medicalstore.security.StoreContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final BillRepository billRepository;
    private final StoreRepository storeRepository;
    private final StoreContext storeContext;

    public Page<CustomerDto> getAllCustomers(Pageable pageable) {
        UUID storeId = storeContext.getCurrentStoreId();
        return customerRepository.findByStoreId(storeId, pageable)
                .map(this::mapToDto);
    }

    public Page<CustomerDto> searchCustomers(String search, Pageable pageable) {
        UUID storeId = storeContext.getCurrentStoreId();
        return customerRepository.searchByStoreId(storeId, search, pageable)
                .map(this::mapToDto);
    }

    public CustomerDto getCustomerById(UUID id) {
        UUID storeId = storeContext.getCurrentStoreId();
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));
        
        if (!customer.getStore().getId().equals(storeId)) {
            throw new ResourceNotFoundException("Customer not found");
        }
        
        return mapToDto(customer);
    }

    @Transactional
    public CustomerDto createCustomer(CustomerDto dto) {
        UUID storeId = storeContext.getCurrentStoreId();
        
        // Check if customer with same phone already exists
        if (dto.getPhone() != null && !dto.getPhone().trim().isEmpty()) {
            Optional<Customer> existing = customerRepository.findByStoreIdAndPhone(storeId, dto.getPhone().trim());
            if (existing.isPresent()) {
                throw new BadRequestException("Customer with this phone number already exists");
            }
        }
        
        Store store = storeRepository.findById(storeId)
                .orElseThrow(() -> new ResourceNotFoundException("Store not found"));
        
        Customer customer = Customer.builder()
                .store(store)
                .name(dto.getName().trim())
                .phone(dto.getPhone() != null ? dto.getPhone().trim() : null)
                .email(dto.getEmail() != null ? dto.getEmail().trim() : null)
                .address(dto.getAddress() != null ? dto.getAddress().trim() : null)
                .build();
        
        customer = customerRepository.save(customer);
        log.info("Created customer: {}", customer.getName());
        return mapToDto(customer);
    }

    @Transactional
    public CustomerDto updateCustomer(UUID id, CustomerDto dto) {
        UUID storeId = storeContext.getCurrentStoreId();
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));
        
        if (!customer.getStore().getId().equals(storeId)) {
            throw new ResourceNotFoundException("Customer not found");
        }
        
        if (dto.getName() != null && !dto.getName().trim().isEmpty()) {
            customer.setName(dto.getName().trim());
        }
        if (dto.getPhone() != null) {
            String phone = dto.getPhone().trim();
            if (!phone.isEmpty()) {
                Optional<Customer> existing = customerRepository.findByStoreIdAndPhone(storeId, phone);
                if (existing.isPresent() && !existing.get().getId().equals(id)) {
                    throw new BadRequestException("Customer with this phone number already exists");
                }
            }
            customer.setPhone(phone.isEmpty() ? null : phone);
        }
        if (dto.getEmail() != null) {
            customer.setEmail(dto.getEmail().trim().isEmpty() ? null : dto.getEmail().trim());
        }
        if (dto.getAddress() != null) {
            customer.setAddress(dto.getAddress().trim().isEmpty() ? null : dto.getAddress().trim());
        }
        
        customer = customerRepository.save(customer);
        log.info("Updated customer: {}", customer.getName());
        return mapToDto(customer);
    }

    @Transactional
    public void deleteCustomer(UUID id) {
        UUID storeId = storeContext.getCurrentStoreId();
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));
        
        if (!customer.getStore().getId().equals(storeId)) {
            throw new ResourceNotFoundException("Customer not found");
        }
        
        customerRepository.delete(customer);
        log.info("Deleted customer: {}", customer.getName());
    }

    private CustomerDto mapToDto(Customer customer) {
        // Calculate statistics
        Long totalPurchases = billRepository.countByStoreIdAndCustomerId(
                customer.getStore().getId(), customer.getId());
        
        Double totalSpent = billRepository.sumTotalAmountByStoreIdAndCustomerId(
                customer.getStore().getId(), customer.getId());
        
        return CustomerDto.builder()
                .id(customer.getId())
                .name(customer.getName())
                .phone(customer.getPhone())
                .email(customer.getEmail())
                .address(customer.getAddress())
                .createdAt(customer.getCreatedAt())
                .totalPurchases(totalPurchases != null ? totalPurchases : 0L)
                .totalSpent(totalSpent != null ? totalSpent : 0.0)
                .build();
    }
}

