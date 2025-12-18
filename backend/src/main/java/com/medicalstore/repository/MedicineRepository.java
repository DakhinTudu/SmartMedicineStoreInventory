package com.medicalstore.repository;

import com.medicalstore.entity.Medicine;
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
public interface MedicineRepository extends JpaRepository<Medicine, UUID> {
    Page<Medicine> findByStoreId(UUID storeId, Pageable pageable);
    
    Optional<Medicine> findByStoreIdAndBarcode(UUID storeId, String barcode);
    
    @Query("SELECT m FROM Medicine m WHERE m.store.id = :storeId AND " +
           "(LOWER(m.name) LIKE LOWER(CONCAT('%', :searchTerm, '%')) OR " +
           "LOWER(m.barcode) LIKE LOWER(CONCAT('%', :searchTerm, '%')))")
    Page<Medicine> searchByStoreId(@Param("storeId") UUID storeId, 
                                   @Param("searchTerm") String searchTerm, 
                                   Pageable pageable);
    
    @Query("SELECT m FROM Medicine m WHERE m.store.id = :storeId AND m.expiryDate BETWEEN :startDate AND :endDate")
    Page<Medicine> findExpiringMedicines(@Param("storeId") UUID storeId, 
                                      @Param("startDate") LocalDate startDate, 
                                      @Param("endDate") LocalDate endDate,
                                      Pageable pageable);
    
    @Query("SELECT m FROM Medicine m WHERE m.store.id = :storeId AND m.totalUnits <= :threshold")
    Page<Medicine> findLowStockMedicines(@Param("storeId") UUID storeId, 
                                         @Param("threshold") Integer threshold,
                                         Pageable pageable);
    
    @Query("SELECT m FROM Medicine m WHERE m.store.id = :storeId AND m.expiryDate < :today")
    Page<Medicine> findExpiredMedicines(@Param("storeId") UUID storeId, 
                                        @Param("today") LocalDate today,
                                        Pageable pageable);
    
    @Query("SELECT m FROM Medicine m WHERE m.store.id = :storeId AND m.expiryDate < :today AND m.totalUnits > 0")
    Page<Medicine> findWastedMedicines(@Param("storeId") UUID storeId, 
                                      @Param("today") LocalDate today,
                                      Pageable pageable);
    
    @Query("SELECT COALESCE(SUM(m.totalUnits), 0) FROM Medicine m WHERE m.store.id = :storeId")
    Long sumTotalUnitsByStoreId(@Param("storeId") UUID storeId);
    
    @Query("SELECT COALESCE(SUM(m.totalUnits * m.purchasePrice), 0.0) FROM Medicine m WHERE m.store.id = :storeId AND m.purchasePrice IS NOT NULL")
    Double sumStockValueAtPurchaseByStoreId(@Param("storeId") UUID storeId);
    
    @Query("SELECT COALESCE(SUM(m.totalUnits * m.unitPrice), 0.0) FROM Medicine m WHERE m.store.id = :storeId")
    Double sumStockValueAtSaleByStoreId(@Param("storeId") UUID storeId);
}

