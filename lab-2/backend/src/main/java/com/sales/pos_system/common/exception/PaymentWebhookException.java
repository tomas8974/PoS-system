package com.sales.pos_system.common.exception;

/**
 * Exception thrown when Stripe webhook verification fails.
 * Used for signature verification errors or other webhook-related issues.
 */
public class PaymentWebhookException extends RuntimeException {
    public PaymentWebhookException(String message) {
        super(message);
    }

    public PaymentWebhookException(String message, Throwable cause) {
        super(message, cause);
    }
}
