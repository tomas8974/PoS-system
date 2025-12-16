package com.sales.pos_system.payment.controller;

import com.sales.pos_system.payment.dto.GiftCardBalanceResponse;
import com.sales.pos_system.payment.dto.GiftCardCreateRequest;
import com.sales.pos_system.payment.dto.GiftCardResponse;
import com.sales.pos_system.payment.entity.GiftCard;
import com.sales.pos_system.payment.service.GiftCardService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/gift-cards")
@RequiredArgsConstructor
public class GiftCardController {

    private final GiftCardService giftCardService;

    /**
     * Create a new gift card (ADMIN/MANAGER only)
     */
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<GiftCardResponse> createGiftCard(
            @Valid @RequestBody GiftCardCreateRequest request) {
        GiftCard giftCard = giftCardService.createGiftCard(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(mapToResponse(giftCard));
    }

    /**
     * Get all gift cards for a merchant (ADMIN/MANAGER only)
     */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<List<GiftCardResponse>> getGiftCards(@RequestParam UUID merchantId) {
        List<GiftCard> giftCards = giftCardService.getGiftCardsByMerchant(merchantId);
        List<GiftCardResponse> responses = giftCards.stream()
                .map(this::mapToResponse)
                .toList();
        return ResponseEntity.ok(responses);
    }

    /**
     * Check gift card balance (any authenticated user can check)
     */
    @GetMapping("/{code}/balance")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<GiftCardBalanceResponse> getBalance(
            @PathVariable String code,
            @RequestParam UUID merchantId) {
        GiftCard giftCard = giftCardService.findByCode(code, merchantId);
        return ResponseEntity.ok(GiftCardBalanceResponse.builder()
                .code(maskCode(giftCard.getCode()))
                .balanceCents(giftCard.getCurrentBalanceCents())
                .isValid(giftCard.isValid())
                .build());
    }

    /**
     * Deactivate a gift card (ADMIN/MANAGER only)
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<Void> deactivateGiftCard(@PathVariable UUID id) {
        giftCardService.deactivateGiftCard(id);
        return ResponseEntity.noContent().build();
    }

    private GiftCardResponse mapToResponse(GiftCard giftCard) {
        return GiftCardResponse.builder()
                .id(giftCard.getId())
                .code(maskCode(giftCard.getCode()))
                .originalBalanceCents(giftCard.getOriginalBalanceCents())
                .currentBalanceCents(giftCard.getCurrentBalanceCents())
                .isActive(giftCard.getIsActive())
                .expiresAt(giftCard.getExpiresAt())
                .createdAt(giftCard.getCreatedAt())
                .build();
    }

    private String maskCode(String code) {
        if (code == null || code.length() <= 4) {
            return code;
        }
        // Show first 2 and last 4 characters
        return code.substring(0, 2) + "****" + code.substring(code.length() - 2);
    }
}
