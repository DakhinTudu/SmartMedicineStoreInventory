package com.medicalstore.repository;

import com.medicalstore.entity.Customer;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface CustomerRepository extends JpaRepository<Customer, UUID> {
    Page<Customer> findByStoreId(UUID storeId, Pageable pageable);
    
    @Query("SELECT c FROM Customer c WHERE c.store.id = :storeId AND " +
           "(LOWER(c.name) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "c.phone LIKE CONCAT('%', :search, '%'))")
    Page<Customer> searchByStoreId(@Param("storeId") UUID storeId, 
                                    @Param("search") String search, 
                                    Pageable pageable);
    
    Optional<Customer> findByStoreIdAndPhone(UUID storeId, String phone);
}

