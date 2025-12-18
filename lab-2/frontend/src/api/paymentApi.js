import apiClient from '../utils/apiClient';

/**
 * Payment API for Stripe integration
 * Supports card payments (via Stripe PaymentIntent) and gift card payments
 */
const paymentApi = {
  /**
   * Create a payment intent for card payment processing
   * @param {string} orderId - Order ID
   * @param {number} amountCents - Amount in cents
   * @param {string} method - Payment method (CARD, CASH, GIFT_CARD)
   * @returns {object} Payment intent with clientSecret for Stripe
   */
  createPaymentIntent: async (orderId, amountCents, method = 'CARD') => {
    try {
      const response = await apiClient.post('/payments/initiate', {
        orderId,
        amountCents,
        method,
      });
      return response.data;
    } catch (error) {
      console.error('Error creating payment intent:', error);
      throw error;
    }
  },

  /**
   * Record a gift card payment for an order
   * @param {string} orderId - Order ID
   * @param {string} giftCardCode - Gift card code
   * @returns {object} Payment confirmation
   */
  recordGiftCardPayment: async (orderId, giftCardCode) => {
    try {
      const response = await apiClient.post(`/payments/gift-card/${orderId}`, {
        giftCardCode,
      });
      return response.data;
    } catch (error) {
      console.error('Error recording gift card payment:', error);
      throw error;
    }
  },

  /**
   * Record a cash payment for an order
   * @param {string} orderId - Order ID
   * @param {number} amountCents - Amount in cents
   * @returns {object} Payment confirmation
   */
  recordCashPayment: async (orderId, amountCents) => {
    try {
      const response = await apiClient.post(`/payments/cash/${orderId}`, {
        amountCents,
      });
      return response.data;
    } catch (error) {
      console.error('Error recording cash payment:', error);
      throw error;
    }
  },

  /**
   * Get payment details by ID
   * @param {string} paymentId - Payment ID
   * @returns {object} Payment information
   */
  getPaymentById: async (paymentId) => {
    try {
      const response = await apiClient.get(`/payments/${paymentId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching payment:', error);
      throw error;
    }
  },

  /**
   * Get order balance (total, paid, remaining)
   * Used for split payment tracking
   * @param {string} orderId - Order ID
   * @returns {object} Balance info { totalCents, paidCents, remainingCents, paymentStatus }
   */
  getOrderBalance: async (orderId) => {
    try {
      const response = await apiClient.get(`/payments/orders/${orderId}/balance`);
      return response.data;
    } catch (error) {
      console.error('Error fetching order balance:', error);
      throw error;
    }
  },
};

export default paymentApi;
