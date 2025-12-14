package com.sales.pos_system.common.exception;

public class PaymentWebhookException extends RuntimeException {
    public PaymentWebhookException(String message) {
        super(message);
    }

    public PaymentWebhookException(String message, Throwable cause) {
        super(message, cause);
    }
}
