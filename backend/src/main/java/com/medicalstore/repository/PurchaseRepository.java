package com.medicalstore.repository;

import com.medicalstore.entity.Purchase;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PurchaseRepository extends JpaRepository<Purchase, UUID> {
    Page<Purchase> findByStoreId(UUID storeId, Pageable pageable);
    
    Page<Purchase> findByStoreIdAndPurchaseDateBetween(UUID storeId, LocalDate startDate, LocalDate endDate, Pageable pageable);
    
    Optional<Purchase> findByStoreIdAndPurchaseNumber(UUID storeId, String purchaseNumber);
    
    @Query("SELECT COUNT(p) FROM Purchase p WHERE p.supplier.id = :supplierId")
    Long countBySupplierId(@Param("supplierId") UUID supplierId);
    
    @Query("SELECT COALESCE(SUM(p.totalAmount), 0) FROM Purchase p WHERE p.supplier.id = :supplierId")
    Double sumTotalAmountBySupplierId(@Param("supplierId") UUID supplierId);
    
    @Query("SELECT COALESCE(SUM(p.totalAmount), 0) FROM Purchase p WHERE p.store.id = :storeId AND p.purchaseDate >= :startDate AND p.purchaseDate <= :endDate")
    Double sumTotalAmountByStoreAndDateRange(@Param("storeId") UUID storeId,
                                             @Param("startDate") LocalDate startDate,
                                             @Param("endDate") LocalDate endDate);
}

