import apiClient from '../utils/apiClient';

/**
 * Create a new refund for a closed order.
 * @param {string} orderId - The order ID
 * @param {number} amountCents - Refund amount in cents
 * @param {string} reason - Reason for the refund
 * @param {string|null} paymentId - Optional specific payment to refund
 * @returns {Promise<Object>} The created refund
 */
export async function createRefund(orderId, amountCents, reason, paymentId = null) {
    const response = await apiClient.post('/refunds', {
        orderId,
        amountCents,
        reason,
        orderPaymentId: paymentId
    });
    return response.data;
}

/**
 * Get all refunds for a specific order.
 * @param {string} orderId - The order ID
 * @returns {Promise<Array>} List of refunds
 */
export async function getRefundsByOrder(orderId) {
    const response = await apiClient.get(`/refunds/order/${orderId}`);
    return response.data;
}

/**
 * Get a specific refund by ID.
 * @param {string} refundId - The refund ID
 * @returns {Promise<Object>} The refund
 */
export async function getRefundById(refundId) {
    const response = await apiClient.get(`/refunds/${refundId}`);
    return response.data;
}
