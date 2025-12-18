package com.medicalstore.repository;

import com.medicalstore.entity.Return;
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
public interface ReturnRepository extends JpaRepository<Return, UUID> {
    Page<Return> findByStoreId(UUID storeId, Pageable pageable);
    
    @Query("SELECT r FROM Return r WHERE r.store.id = :storeId AND r.returnDate >= :startDate AND r.returnDate < :endDate")
    Page<Return> findByStoreIdAndReturnDateBetween(@Param("storeId") UUID storeId,
                                                    @Param("startDate") LocalDateTime startDate,
                                                    @Param("endDate") LocalDateTime endDate,
                                                    Pageable pageable);
    
    Optional<Return> findByStoreIdAndReturnNumber(UUID storeId, String returnNumber);
    
    @Query("SELECT COALESCE(SUM(r.totalAmount), 0) FROM Return r WHERE r.store.id = :storeId AND r.returnDate >= :startDate AND r.returnDate < :endDate")
    Double sumTotalAmountByStoreAndDateRange(@Param("storeId") UUID storeId,
                                             @Param("startDate") LocalDateTime startDate,
                                             @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT COUNT(r) FROM Return r WHERE r.store.id = :storeId AND r.returnDate >= :startDate AND r.returnDate < :endDate")
    Long countByStoreIdAndDateRange(@Param("storeId") UUID storeId,
                                   @Param("startDate") LocalDateTime startDate,
                                   @Param("endDate") LocalDateTime endDate);
}

