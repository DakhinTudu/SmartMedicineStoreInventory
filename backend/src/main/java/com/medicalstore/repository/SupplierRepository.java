package com.medicalstore.repository;

import com.medicalstore.entity.Supplier;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface SupplierRepository extends JpaRepository<Supplier, UUID> {
    Page<Supplier> findByStoreId(UUID storeId, Pageable pageable);
    
    @Query("SELECT s FROM Supplier s WHERE s.store.id = :storeId AND " +
           "(LOWER(s.name) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(s.contactPerson) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "s.phone LIKE CONCAT('%', :search, '%'))")
    Page<Supplier> searchByStoreId(@Param("storeId") UUID storeId, 
                                    @Param("search") String search, 
                                    Pageable pageable);
}

