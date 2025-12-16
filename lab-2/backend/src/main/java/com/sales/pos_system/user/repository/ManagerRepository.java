package com.sales.pos_system.user.repository;

import com.sales.pos_system.user.entity.Manager;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ManagerRepository extends JpaRepository<Manager, UUID> {

    List<Manager> findByMerchantId(UUID merchantId);

    Page<Manager> findByMerchantId(UUID merchantId, Pageable pageable);

    @Query("SELECT COUNT(m) FROM Manager m WHERE m.merchant.id = :merchantId")
    long countByMerchantId(@Param("merchantId") UUID merchantId);

    @Query("SELECT m FROM Manager m JOIN m.subordinates e WHERE e.id = :employeeId")
    List<Manager> findManagersOfEmployee(@Param("employeeId") UUID employeeId);

    @Query("SELECT m FROM Manager m JOIN m.supervisors a WHERE a.id = :adminId")
    List<Manager> findBySupervisorAdminId(@Param("adminId") UUID adminId);
}
