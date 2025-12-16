package com.sales.pos_system.user.repository;

import com.sales.pos_system.user.entity.Admin;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface AdminRepository extends JpaRepository<Admin, UUID> {

    @Query("SELECT a FROM Admin a JOIN a.accessibleMerchants m WHERE m.id = :merchantId")
    List<Admin> findAdminsWithAccessToMerchant(@Param("merchantId") UUID merchantId);

    @Query("SELECT a FROM Admin a JOIN a.supervisedManagers m WHERE m.id = :managerId")
    List<Admin> findAdminsSupervisingManager(@Param("managerId") UUID managerId);

    @Query("SELECT CASE WHEN COUNT(am) > 0 THEN true ELSE false END " +
           "FROM Admin a JOIN a.accessibleMerchants am " +
           "WHERE a.id = :adminId AND am.id = :merchantId")
    boolean hasAccessToMerchant(@Param("adminId") UUID adminId, @Param("merchantId") UUID merchantId);
}
