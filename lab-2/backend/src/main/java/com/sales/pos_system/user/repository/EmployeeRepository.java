package com.sales.pos_system.user.repository;

import com.sales.pos_system.common.enums.EmployeeType;
import com.sales.pos_system.common.enums.UserStatus;
import com.sales.pos_system.user.entity.Employee;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface EmployeeRepository extends JpaRepository<Employee, UUID> {

    List<Employee> findByMerchantId(UUID merchantId);

    Page<Employee> findByMerchantId(UUID merchantId, Pageable pageable);

    List<Employee> findByMerchantIdAndStatus(UUID merchantId, UserStatus status);

    List<Employee> findByServiceRole(EmployeeType serviceRole);

    List<Employee> findByMerchantIdAndServiceRole(UUID merchantId, EmployeeType serviceRole);

    @Query("SELECT e FROM Employee e WHERE e.merchant.id = :merchantId AND e.status = 'ACTIVE'")
    List<Employee> findActiveByMerchantId(@Param("merchantId") UUID merchantId);

    @Query("SELECT COUNT(e) FROM Employee e WHERE e.merchant.id = :merchantId")
    long countByMerchantId(@Param("merchantId") UUID merchantId);

    @Query("SELECT e FROM Employee e JOIN e.supervisors m WHERE m.id = :managerId")
    List<Employee> findByManagerId(@Param("managerId") UUID managerId);
}
