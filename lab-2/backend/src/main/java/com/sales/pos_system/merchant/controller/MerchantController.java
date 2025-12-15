package com.sales.pos_system.merchant.controller;

import com.sales.pos_system.catalog.dto.ServiceResponse;
import com.sales.pos_system.catalog.entity.Service;
import com.sales.pos_system.merchant.dto.MerchantCreateRequest;
import com.sales.pos_system.merchant.dto.MerchantResponse;
import com.sales.pos_system.merchant.dto.MerchantUpdateRequest;
import com.sales.pos_system.merchant.entity.Merchant;
import com.sales.pos_system.merchant.service.MerchantService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/merchants")
@RequiredArgsConstructor
public class MerchantController {

    private final MerchantService merchantService;

    @PostMapping
    public ResponseEntity<MerchantResponse> createMerchant(
            @RequestBody MerchantCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(mapToResponse(merchantService.createMerchant(request)));
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<MerchantResponse> getMerchantById(@PathVariable UUID id) {
        return ResponseEntity.ok(mapToResponse(merchantService.getMerchantById(id)));
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<MerchantResponse>> getAllMerchants() {
        List<Merchant> merchants = merchantService.getAllMerchants();
        List<MerchantResponse> responses = merchants.stream()
            .map(this::mapToResponse)
            .toList();
        return ResponseEntity.ok(responses);
    }

    @GetMapping("/paged")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Page<MerchantResponse>> findAllMerchants(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size,
        @RequestParam(defaultValue = "name") String sortBy,
        @RequestParam(defaultValue = "true") boolean ascending
    ) {
        Sort sort = ascending ? Sort.by(sortBy).ascending() : Sort.by(sortBy).descending();
        Pageable pageable = PageRequest.of(page, size, sort);
        Page<Merchant> merchants = merchantService.findAllMerchants(pageable);
        Page<MerchantResponse> responses = merchants.map(this::mapToResponse);
        return ResponseEntity.ok(responses);
    }

    @PatchMapping("/{id}")
    public ResponseEntity<MerchantResponse> updateMerchant(
            @PathVariable UUID id,
            @Valid @RequestBody MerchantUpdateRequest request) {
        return ResponseEntity.ok(mapToResponse(merchantService.updateMerchant(id, request)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('OWNER')")
    public ResponseEntity<Void> deleteMerchant(@PathVariable UUID id) {
        merchantService.deleteMerchant(id);
        return ResponseEntity.noContent().build();
    }

    private MerchantResponse mapToResponse(Merchant merchant) {
        return MerchantResponse.builder()
            .id(merchant.getId())
            .name(merchant.getName())
            .email(merchant.getEmail())
            .phone(merchant.getPhone())
            .plan(merchant.getPlan())
            .build();
    }
}
