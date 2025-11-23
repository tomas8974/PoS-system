package com.sales.pos_system.catalog.repository;

import com.sales.pos_system.catalog.entity.Service;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ServiceRepository extends JpaRepository<Service, UUID> {

    List<Service> findByMerchantId(UUID merchantId);

    Optional<Service> findByIdAndMerchantId(UUID id, UUID merchantId);
}
