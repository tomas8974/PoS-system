package com.sales.pos_system.common.exception;

/**
 * Exception thrown when payment processing fails.
 * Used for errors related to payment intent creation, processing, or other payment operations.
 */
public class PaymentProcessingException extends RuntimeException {
    public PaymentProcessingException(String message) {
        super(message);
    }

    public PaymentProcessingException(String message, Throwable cause) {
        super(message, cause);
    }
}
