package com.sales.pos_system.payment.service;

import com.sales.pos_system.audit.service.AuditService;
import com.sales.pos_system.common.exception.BusinessException;
import com.sales.pos_system.common.exception.ResourceNotFoundException;
import com.sales.pos_system.merchant.repository.MerchantRepository;
import com.sales.pos_system.payment.dto.GiftCardCreateRequest;
import com.sales.pos_system.payment.entity.GiftCard;
import com.sales.pos_system.payment.repository.GiftCardRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
@Slf4j
public class GiftCardServiceImpl implements GiftCardService {

    private final GiftCardRepository giftCardRepository;
    private final MerchantRepository merchantRepository;
    private final AuditService auditService;

    @Override
    public GiftCard createGiftCard(GiftCardCreateRequest request) {
        log.info("Creating gift card with code: {} for merchant: {}",
                maskCode(request.getCode()), request.getMerchantId());

        var merchant = merchantRepository.findById(request.getMerchantId())
                .orElseThrow(() -> new ResourceNotFoundException("Merchant", request.getMerchantId()));

        // Check if code already exists for this merchant
        if (giftCardRepository.existsByCodeAndMerchantId(request.getCode(), request.getMerchantId())) {
            throw new BusinessException("Gift card with code " + request.getCode() + " already exists");
        }

        GiftCard giftCard = GiftCard.builder()
                .merchant(merchant)
                .code(request.getCode().toUpperCase())
                .originalBalanceCents(request.getBalanceCents())
                .currentBalanceCents(request.getBalanceCents())
                .isActive(true)
                .expiresAt(request.getExpiresAt())
                .build();

        GiftCard saved = giftCardRepository.save(giftCard);

        // Audit log
        auditService.logAction(
                null,
                "gift_card.created",
                "GiftCard",
                saved.getId(),
                null,
                buildAuditData(saved)
        );

        log.info("Gift card created successfully: {}", saved.getId());
        return saved;
    }

    @Override
    @Transactional(readOnly = true)
    public GiftCard findByCode(String code, UUID merchantId) {
        return giftCardRepository.findByCodeAndMerchantId(code.toUpperCase(), merchantId)
                .orElseThrow(() -> new ResourceNotFoundException("Gift card not found with code: " + code));
    }

    @Override
    public GiftCard validateAndDeduct(String code, UUID merchantId, Integer amountCents) {
        log.info("Validating and deducting {} cents from gift card: {}", amountCents, maskCode(code));

        GiftCard giftCard = findByCode(code, merchantId);

        // Validate the gift card
        if (!giftCard.getIsActive()) {
            throw new BusinessException("Gift card is inactive");
        }

        if (!giftCard.isValid()) {
            throw new BusinessException("Gift card is not valid (may be expired or empty)");
        }

        if (!giftCard.hasSufficientBalance(amountCents)) {
            throw new BusinessException(
                    String.format("Insufficient gift card balance. Available: %d cents, Requested: %d cents",
                            giftCard.getCurrentBalanceCents(), amountCents));
        }

        // Capture before state for audit
        Map<String, Object> dataBefore = buildAuditData(giftCard);

        // Deduct the amount
        giftCard.deductBalance(amountCents);
        GiftCard saved = giftCardRepository.save(giftCard);

        // Audit log
        auditService.logAction(
                null,
                "gift_card.deducted",
                "GiftCard",
                saved.getId(),
                dataBefore,
                buildAuditData(saved)
        );

        log.info("Deducted {} cents from gift card {}. New balance: {} cents",
                amountCents, saved.getId(), saved.getCurrentBalanceCents());

        return saved;
    }

    @Override
    @Transactional(readOnly = true)
    public Integer getBalance(String code, UUID merchantId) {
        GiftCard giftCard = findByCode(code, merchantId);
        return giftCard.getCurrentBalanceCents();
    }

    @Override
    @Transactional(readOnly = true)
    public List<GiftCard> getGiftCardsByMerchant(UUID merchantId) {
        return giftCardRepository.findByMerchantId(merchantId);
    }

    @Override
    public void deactivateGiftCard(UUID giftCardId) {
        GiftCard giftCard = giftCardRepository.findById(giftCardId)
                .orElseThrow(() -> new ResourceNotFoundException("GiftCard", giftCardId));

        Map<String, Object> dataBefore = buildAuditData(giftCard);

        giftCard.setIsActive(false);
        giftCardRepository.save(giftCard);

        // Audit log
        auditService.logAction(
                null,
                "gift_card.deactivated",
                "GiftCard",
                giftCardId,
                dataBefore,
                buildAuditData(giftCard)
        );

        log.info("Gift card {} deactivated", giftCardId);
    }

    private Map<String, Object> buildAuditData(GiftCard giftCard) {
        Map<String, Object> data = new HashMap<>();
        data.put("giftCardId", giftCard.getId() != null ? giftCard.getId().toString() : null);
        data.put("code", maskCode(giftCard.getCode()));
        data.put("originalBalanceCents", giftCard.getOriginalBalanceCents());
        data.put("currentBalanceCents", giftCard.getCurrentBalanceCents());
        data.put("isActive", giftCard.getIsActive());
        data.put("merchantId", giftCard.getMerchant().getId().toString());
        return data;
    }

    private String maskCode(String code) {
        if (code == null || code.length() <= 4) {
            return "****";
        }
        return "****" + code.substring(code.length() - 4);
    }
}
