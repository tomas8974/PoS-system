package com.sales.pos_system.merchant.repository;

import com.sales.pos_system.merchant.entity.AdminMerchant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface AdminMerchantRepository extends JpaRepository<AdminMerchant, UUID> {

    @Query("SELECT am.merchant.id FROM AdminMerchant am WHERE am.admin.id = :adminId")
    List<UUID> findMerchantIdsByAdminId(@Param("adminId") UUID adminId);

    boolean existsByAdminIdAndMerchantId(UUID adminId, UUID merchantId);
}
