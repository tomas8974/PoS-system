package com.sales.pos_system.sms.service;

import com.sales.pos_system.sms.dto.SmsRequest;
import com.sales.pos_system.sms.dto.SmsResponse;

import java.util.UUID;

public interface SmsService {

    SmsResponse sendSms(SmsRequest request);

    void sendReservationConfirmation(UUID merchantId, String phoneNumber,
                                     String customerName, String serviceName, String dateTime);

    void sendReservationConfirmation(UUID merchantId, String phoneNumber,
                                     String customerName, String serviceName,
                                     String dateTime, String merchantAddress);

    void sendReservationCancellation(UUID merchantId, String phoneNumber,
                                     String customerName, String serviceName);

    void sendOrderCompletionNotification(UUID merchantId, String phoneNumber,
                                         String orderReference);

    void sendOrderCancellationNotification(UUID merchantId, String phoneNumber,
                                           String orderReference);
}
