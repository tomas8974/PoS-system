package com.sales.pos_system.catalog.repository;

import com.sales.pos_system.catalog.entity._Service;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ServiceRepository extends JpaRepository<_Service, UUID> {

    List<_Service> findByMerchantId(UUID merchantId);

    Optional<_Service> findByIdAndMerchantId(UUID id, UUID merchantId);
}
