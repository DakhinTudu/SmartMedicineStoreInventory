package com.medicalstore.repository;

import com.medicalstore.entity.BillItem;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.UUID;

@Repository
public interface BillItemRepository extends JpaRepository<BillItem, UUID> {
    @Query(value = "SELECT CAST(bi.medicine_id AS VARCHAR) as medicine_id, SUM(bi.quantity) as totalQuantity " +
           "FROM bill_items bi " +
           "JOIN bills b ON bi.bill_id = b.id " +
           "WHERE b.store_id = CAST(:storeId AS UUID) AND b.created_at >= :startDate AND b.created_at < :endDate " +
           "GROUP BY bi.medicine_id " +
           "ORDER BY totalQuantity DESC",
           countQuery = "SELECT COUNT(DISTINCT bi.medicine_id) " +
           "FROM bill_items bi " +
           "JOIN bills b ON bi.bill_id = b.id " +
           "WHERE b.store_id = CAST(:storeId AS UUID) AND b.created_at >= :startDate AND b.created_at < :endDate",
           nativeQuery = true)
    Page<Object[]> findTopSellingMedicines(@Param("storeId") UUID storeId, 
                                           @Param("startDate") LocalDateTime startDate, 
                                           @Param("endDate") LocalDateTime endDate,
                                           Pageable pageable);
    
    @Query(value = "SELECT CAST(bi.medicine_id AS VARCHAR) as medicine_id, SUM(bi.quantity) as totalQuantity " +
           "FROM bill_items bi " +
           "JOIN bills b ON bi.bill_id = b.id " +
           "WHERE b.store_id = CAST(:storeId AS UUID) AND b.created_at >= :startDate AND b.created_at < :endDate " +
           "GROUP BY bi.medicine_id " +
           "ORDER BY totalQuantity ASC",
           countQuery = "SELECT COUNT(DISTINCT bi.medicine_id) " +
           "FROM bill_items bi " +
           "JOIN bills b ON bi.bill_id = b.id " +
           "WHERE b.store_id = CAST(:storeId AS UUID) AND b.created_at >= :startDate AND b.created_at < :endDate",
           nativeQuery = true)
    Page<Object[]> findLeastSellingMedicines(@Param("storeId") UUID storeId, 
                                             @Param("startDate") LocalDateTime startDate, 
                                             @Param("endDate") LocalDateTime endDate,
                                             Pageable pageable);
    
    @Query("SELECT COALESCE(SUM(bi.quantity), 0) FROM BillItem bi JOIN bi.bill b WHERE b.store.id = :storeId AND b.createdAt >= :startDate AND b.createdAt < :endDate")
    Long sumQuantityByStoreAndDateRange(@Param("storeId") UUID storeId,
                                       @Param("startDate") LocalDateTime startDate,
                                       @Param("endDate") LocalDateTime endDate);
}

