package com.medicalstore.repository;

import com.medicalstore.entity.StockAudit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface StockAuditRepository extends JpaRepository<StockAudit, UUID> {
}
