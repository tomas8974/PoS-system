package com.sales.pos_system.sms.template;

/**
 * Centralized SMS message templates.
 */
public final class SmsTemplates {

    private SmsTemplates() {
        // Utility class - prevent instantiation
    }

    public static String reservationConfirmation(String customerName,
                                                  String serviceName, String dateTime) {
        return String.format(
                "Hi %s! Your reservation for %s on %s has been confirmed. See you then!",
                customerName, serviceName, dateTime
        );
    }

    public static String reservationConfirmation(String customerName,
                                                  String serviceName,
                                                  String dateTime,
                                                  String merchantAddress) {
        return String.format(
                "Hi %s! Your reservation for %s on %s has been confirmed at %s. See you then!",
                customerName, serviceName, dateTime, merchantAddress
        );
    }

    public static String reservationCancellation(String customerName,
                                                  String serviceName) {
        return String.format(
                "Hi %s, your reservation for %s has been cancelled. Contact us if you have questions.",
                customerName, serviceName
        );
    }

    public static String reservationStatusUpdate(String customerName,
                                                  String serviceName, String newStatus) {
        return String.format(
                "Hi %s, your %s reservation status has been updated to: %s",
                customerName, serviceName, newStatus
        );
    }

    public static String orderCompletion(String orderReference) {
        return String.format(
                "Your order #%s has been completed. Thank you for your purchase!",
                orderReference
        );
    }

    public static String orderCancellation(String orderReference) {
        return String.format(
                "Your order #%s has been cancelled. Contact us if you have questions.",
                orderReference
        );
    }
}
