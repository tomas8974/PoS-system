package com.sales.pos_system.user.repository;

import com.sales.pos_system.user.entity.EmployeeManager;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface EmployeeManagerRepository extends JpaRepository<EmployeeManager, UUID> {

    /**
     * Find the relationship between a specific employee and manager
     */
    Optional<EmployeeManager> findByEmployeeIdAndManagerId(UUID employeeId, UUID managerId);

    /**
     * Check if a relationship exists
     */
    boolean existsByEmployeeIdAndManagerId(UUID employeeId, UUID managerId);

    /**
     * Get all manager relationships for an employee
     */
    List<EmployeeManager> findByEmployeeId(UUID employeeId);

    /**
     * Get all subordinate relationships for a manager
     */
    List<EmployeeManager> findByManagerId(UUID managerId);

    /**
     * Delete relationship between employee and manager
     */
    void deleteByEmployeeIdAndManagerId(UUID employeeId, UUID managerId);

    /**
     * Get manager IDs for an employee
     */
    @Query("SELECT em.manager.id FROM EmployeeManager em WHERE em.employee.id = :employeeId")
    List<UUID> findManagerIdsByEmployeeId(@Param("employeeId") UUID employeeId);

    /**
     * Get subordinate IDs for a manager
     */
    @Query("SELECT em.employee.id FROM EmployeeManager em WHERE em.manager.id = :managerId")
    List<UUID> findSubordinateIdsByManagerId(@Param("managerId") UUID managerId);
}
