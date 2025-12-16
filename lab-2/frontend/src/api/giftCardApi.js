import apiClient from '../utils/apiClient';

/**
 * Gift Card API
 * Manages gift cards for merchants
 */
const giftCardApi = {
  /**
   * Create a new gift card
   * @param {object} data - Gift card data
   * @param {string} data.merchantId - Merchant ID
   * @param {string} data.code - Gift card code
   * @param {number} data.balanceCents - Initial balance in cents
   * @param {string} [data.expiresAt] - Expiration date (ISO string)
   * @returns {object} Created gift card
   */
  createGiftCard: async (data) => {
    const response = await apiClient.post('/gift-cards', data);
    return response.data;
  },

  /**
   * Get all gift cards for a merchant
   * @param {string} merchantId - Merchant ID
   * @returns {Array} List of gift cards
   */
  getGiftCards: async (merchantId) => {
    const response = await apiClient.get('/gift-cards', {
      params: { merchantId }
    });
    return response.data;
  },

  /**
   * Check gift card balance
   * @param {string} code - Gift card code
   * @param {string} merchantId - Merchant ID
   * @returns {object} Balance info { code, balanceCents, isValid }
   */
  getGiftCardBalance: async (code, merchantId) => {
    const response = await apiClient.get(`/gift-cards/${code}/balance`, {
      params: { merchantId }
    });
    return response.data;
  },

  /**
   * Deactivate a gift card
   * @param {string} giftCardId - Gift card ID
   * @returns {boolean} Success
   */
  deactivateGiftCard: async (giftCardId) => {
    await apiClient.delete(`/gift-cards/${giftCardId}`);
    return true;
  },

  /**
   * Use gift card for payment
   * @param {string} orderId - Order ID
   * @param {string} giftCardCode - Gift card code
   * @param {number} amountCents - Amount to charge in cents
   * @returns {object} Payment confirmation
   */
  payWithGiftCard: async (orderId, giftCardCode, amountCents) => {
    const response = await apiClient.post(`/payments/orders/${orderId}/gift-card`, {
      giftCardCode,
      amountCents
    });
    return response.data;
  }
};

export default giftCardApi;
