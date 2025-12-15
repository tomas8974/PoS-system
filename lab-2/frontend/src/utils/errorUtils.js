// HTTP status code mappings
const HTTP_ERROR_MESSAGES = {
  400: "Invalid request. Please check your input.",
  401: "Session expired. Please log in again.",
  403: "Access denied. You don't have permission for this action.",
  404: "Resource not found.",
  409: "Conflict. This resource may already exist.",
  500: "Server error. Please try again later.",
  503: "Service unavailable. Please try again later."
};

// Stripe status mappings
const STRIPE_STATUS_MESSAGES = {
  requires_action: "Please complete card verification in the popup window.",
  requires_payment_method: "Payment failed. Please try a different card.",
  processing: "Payment is processing. Please wait.",
  canceled: "Payment was canceled.",
  succeeded: "Payment successful!"
};

/**
 * Formats API errors into user-friendly messages.
 * Priority: backend message > HTTP status mapping > network error > fallback
 * @param {Error} error - The error object from axios or other source
 * @param {string} fallbackMessage - Default message if no specific message found
 * @returns {string} User-friendly error message
 */
export function formatApiError(error, fallbackMessage = "An error occurred.") {
  // Backend provided a message
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }

  // HTTP status code mapping
  const status = error?.response?.status;
  if (status && HTTP_ERROR_MESSAGES[status]) {
    return HTTP_ERROR_MESSAGES[status];
  }

  // Network error
  if (error?.message === "Network Error") {
    return "Unable to connect. Please check your internet connection.";
  }

  // Timeout error
  if (error?.code === "ECONNABORTED") {
    return "Request timed out. Please try again.";
  }

  // Fallback
  return error?.message || fallbackMessage;
}

/**
 * Formats Stripe payment statuses into user-friendly messages.
 * @param {string} status - Stripe payment intent status
 * @returns {string} User-friendly status message
 */
export function formatStripeStatus(status) {
  return STRIPE_STATUS_MESSAGES[status] || `Payment status: ${status}`;
}
