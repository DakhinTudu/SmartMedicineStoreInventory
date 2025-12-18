package com.medicalstore.repository;

import com.medicalstore.entity.Bill;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface BillRepository extends JpaRepository<Bill, UUID> {
    Page<Bill> findByStoreId(UUID storeId, Pageable pageable);
    
    Optional<Bill> findByStoreIdAndId(UUID storeId, UUID id);
    
    Optional<Bill> findByStoreIdAndBillNumber(UUID storeId, String billNumber);
    
    @Query("SELECT COUNT(b) FROM Bill b WHERE b.store.id = :storeId AND b.createdAt >= :startDate AND b.createdAt < :endDate")
    Long countBillsByStoreAndDateRange(@Param("storeId") UUID storeId, 
                                       @Param("startDate") LocalDateTime startDate, 
                                       @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT COALESCE(SUM(b.totalAmount), 0) FROM Bill b WHERE b.store.id = :storeId AND b.createdAt >= :startDate AND b.createdAt < :endDate")
    Double getTotalSalesByStoreAndDateRange(@Param("storeId") UUID storeId, 
                                           @Param("startDate") LocalDateTime startDate, 
                                           @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT COUNT(b) FROM Bill b WHERE b.store.id = :storeId AND b.customer.id = :customerId")
    Long countByStoreIdAndCustomerId(@Param("storeId") UUID storeId, @Param("customerId") UUID customerId);
    
    @Query("SELECT COALESCE(SUM(b.totalAmount), 0) FROM Bill b WHERE b.store.id = :storeId AND b.customer.id = :customerId")
    Double sumTotalAmountByStoreIdAndCustomerId(@Param("storeId") UUID storeId, @Param("customerId") UUID customerId);
    
    @Query("SELECT COALESCE(SUM(b.totalAmount), 0) FROM Bill b WHERE b.store.id = :storeId AND b.createdAt >= :startDate AND b.createdAt < :endDate AND b.paymentMode = :paymentMode")
    Double sumTotalAmountByStoreAndDateRangeAndPaymentMode(@Param("storeId") UUID storeId,
                                                           @Param("startDate") LocalDateTime startDate,
                                                           @Param("endDate") LocalDateTime endDate,
                                                           @Param("paymentMode") String paymentMode);
}

