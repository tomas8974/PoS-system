package com.sales.pos_system.sms.service;

import com.sales.pos_system.merchant.service.MerchantService;
import com.sales.pos_system.sms.dto.SmsRequest;
import com.sales.pos_system.sms.dto.SmsResponse;
import com.sales.pos_system.sms.template.SmsTemplates;
import com.twilio.rest.api.v2010.account.Message;
import com.twilio.type.PhoneNumber;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class TwilioSmsServiceImpl implements SmsService {

    private final MerchantService merchantService;

    @Value("${twilio.phone.number}")
    private String fromPhoneNumber;

    @Value("${twilio.test.phone}")
    private String testPhoneNumber;

    @Override
    public SmsResponse sendSms(SmsRequest request) {
        log.debug("Sending SMS to: {}", request.getToPhoneNumber());

        try {
            Message message = Message.creator(
                    new PhoneNumber(request.getToPhoneNumber()),
                    new PhoneNumber(fromPhoneNumber),
                    request.getMessage()
            ).create();

            log.info("SMS sent successfully. SID: {}, Status: {}",
                    message.getSid(), message.getStatus());

            return SmsResponse.builder()
                    .messageId(message.getSid())
                    .status(message.getStatus().toString())
                    .success(true)
                    .build();

        } catch (Exception e) {
            log.error("Failed to send SMS to {}: {}",
                    request.getToPhoneNumber(), e.getMessage(), e);

            return SmsResponse.builder()
                    .success(false)
                    .errorMessage(e.getMessage())
                    .build();
        }
    }

    @Override
    public void sendReservationConfirmation(UUID merchantId, String phoneNumber,
                                            String customerName, String serviceName, String dateTime) {
        if (!isSmsEnabledForMerchant(merchantId)) {
            log.debug("SMS not enabled for merchant: {}", merchantId);
            return;
        }

        String message = SmsTemplates.reservationConfirmation(
                customerName, serviceName, dateTime);
        sendSmsWithLogging(phoneNumber, message, "reservation confirmation");
    }

    @Override
    public void sendReservationConfirmation(UUID merchantId, String phoneNumber,
                                            String customerName, String serviceName,
                                            String dateTime, String merchantAddress) {
        if (!isSmsEnabledForMerchant(merchantId)) {
            log.debug("SMS not enabled for merchant: {}", merchantId);
            return;
        }

        // Test mode: override recipient with PERSONAL_PHONE_NUMBER when set
        String targetPhone = (testPhoneNumber != null && !testPhoneNumber.isBlank())
                ? testPhoneNumber : phoneNumber;

        String message = SmsTemplates.reservationConfirmation(
                customerName, serviceName, dateTime, merchantAddress);
        sendSmsWithLogging(targetPhone, message, "reservation confirmation");
    }

    @Override
    public void sendReservationCancellation(UUID merchantId, String phoneNumber,
                                            String customerName, String serviceName) {
        if (!isSmsEnabledForMerchant(merchantId)) {
            return;
        }

        String message = SmsTemplates.reservationCancellation(customerName, serviceName);
        sendSmsWithLogging(phoneNumber, message, "reservation cancellation");
    }

    @Override
    public void sendOrderCompletionNotification(UUID merchantId, String phoneNumber,
                                                String orderReference) {
        if (!isSmsEnabledForMerchant(merchantId) || phoneNumber == null) {
            return;
        }

        String message = SmsTemplates.orderCompletion(orderReference);
        sendSmsWithLogging(phoneNumber, message, "order completion");
    }

    @Override
    public void sendOrderCancellationNotification(UUID merchantId, String phoneNumber,
                                                  String orderReference) {
        if (!isSmsEnabledForMerchant(merchantId) || phoneNumber == null) {
            return;
        }

        String message = SmsTemplates.orderCancellation(orderReference);
        sendSmsWithLogging(phoneNumber, message, "order cancellation");
    }

    // ==================== PRIVATE HELPERS ====================

    private boolean isSmsEnabledForMerchant(UUID merchantId) {
        return merchantService.isSmsEnabled(merchantId);
    }

    private void sendSmsWithLogging(String phoneNumber, String message, String context) {
        log.info("Sending {} SMS to: {}", context, phoneNumber);

        SmsResponse response = sendSms(SmsRequest.builder()
                .toPhoneNumber(phoneNumber)
                .message(message)
                .build());

        if (!response.isSuccess()) {
            log.warn("Failed to send {} SMS: {}", context, response.getErrorMessage());
            // Don't throw - SMS failure shouldn't break the main flow
        }
    }
}
