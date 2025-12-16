package com.sales.pos_system.user.repository;

import com.sales.pos_system.user.entity.ManagerAdmin;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ManagerAdminRepository extends JpaRepository<ManagerAdmin, UUID> {

    boolean existsByManagerIdAndAdminId(UUID managerId, UUID adminId);

    Optional<ManagerAdmin> findByManagerIdAndAdminId(UUID managerId, UUID adminId);

    void deleteByManagerIdAndAdminId(UUID managerId, UUID adminId);

    @Query("SELECT ma.admin.id FROM ManagerAdmin ma WHERE ma.manager.id = :managerId")
    List<UUID> findAdminIdsByManagerId(@Param("managerId") UUID managerId);

    @Query("SELECT ma.manager.id FROM ManagerAdmin ma WHERE ma.admin.id = :adminId")
    List<UUID> findManagerIdsByAdminId(@Param("adminId") UUID adminId);

    List<ManagerAdmin> findByManagerId(UUID managerId);

    List<ManagerAdmin> findByAdminId(UUID adminId);
}
