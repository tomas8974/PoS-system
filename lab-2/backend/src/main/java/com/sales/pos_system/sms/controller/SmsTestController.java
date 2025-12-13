package com.sales.pos_system.sms.controller;

import com.sales.pos_system.sms.dto.SmsRequest;
import com.sales.pos_system.sms.dto.SmsResponse;
import com.sales.pos_system.sms.service.SmsService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Test controller for SMS functionality.
 * Use this to verify Twilio integration is working.
 */
@RestController
@RequestMapping("/api/sms")
@RequiredArgsConstructor
@Slf4j
public class SmsTestController {

    private final SmsService smsService;

    @Value("${twilio.test.phone:}")
    private String testPhoneNumber;

    /**
     * Send a test SMS to the configured PERSONAL_PHONE_NUMBER.
     *
     * Usage: POST /api/sms/test
     * Or with custom phone: POST /api/sms/test?phone=+1234567890
     */
    @PostMapping("/test")
    public ResponseEntity<SmsResponse> testSms(
            @RequestParam(required = false) String phone,
            @RequestParam(required = false, defaultValue = "Hello from CPS! This is a test SMS.") String message) {

        String targetPhone = phone != null ? phone : testPhoneNumber;

        if (targetPhone == null || targetPhone.isBlank()) {
            return ResponseEntity.badRequest().body(
                    SmsResponse.builder()
                            .success(false)
                            .errorMessage("No phone number provided. Set PERSONAL_PHONE_NUMBER in .env or pass ?phone=+xxx")
                            .build()
            );
        }

        log.info("Sending test SMS to: {}", targetPhone);

        SmsResponse response = smsService.sendSms(
                SmsRequest.builder()
                        .toPhoneNumber(targetPhone)
                        .message(message)
                        .build()
        );

        if (response.isSuccess()) {
            return ResponseEntity.ok(response);
        } else {
            return ResponseEntity.internalServerError().body(response);
        }
    }
}
