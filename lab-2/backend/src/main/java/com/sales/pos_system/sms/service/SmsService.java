package com.sales.pos_system.sms.service;

import com.sales.pos_system.sms.dto.SmsRequest;
import com.sales.pos_system.sms.dto.SmsResponse;

import java.util.UUID;

/**
 * SMS service interface for sending notifications.
 * Provider-agnostic interface that can support Twilio or other SMS providers.
 */
public interface SmsService {

    /**
     * Sends an SMS message.
     *
     * @param request contains phone number and message
     * @return SmsResponse with delivery status
     */
    SmsResponse sendSms(SmsRequest request);

    /**
     * Sends reservation confirmation SMS.
     * Checks merchant SMS feature flag internally.
     *
     * @param merchantId for feature gating check
     * @param phoneNumber customer phone
     * @param customerName customer name
     * @param serviceName booked service
     * @param dateTime reservation date/time formatted
     */
    void sendReservationConfirmation(UUID merchantId, String phoneNumber,
                                     String customerName, String serviceName, String dateTime);

    /**
     * Sends reservation confirmation SMS with merchant address.
     * Uses test phone override when PERSONAL_PHONE_NUMBER is set.
     *
     * @param merchantId for feature gating check
     * @param phoneNumber customer phone
     * @param customerName customer name
     * @param serviceName booked service
     * @param dateTime reservation date/time formatted
     * @param merchantAddress merchant location address
     */
    void sendReservationConfirmation(UUID merchantId, String phoneNumber,
                                     String customerName, String serviceName,
                                     String dateTime, String merchantAddress);

    /**
     * Sends reservation cancellation SMS.
     */
    void sendReservationCancellation(UUID merchantId, String phoneNumber,
                                     String customerName, String serviceName);

    /**
     * Sends order completion SMS (if customer phone available).
     */
    void sendOrderCompletionNotification(UUID merchantId, String phoneNumber,
                                         String orderReference);

    /**
     * Sends order cancellation SMS (if customer phone available).
     */
    void sendOrderCancellationNotification(UUID merchantId, String phoneNumber,
                                           String orderReference);
}
