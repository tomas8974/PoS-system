import apiClient from '../utils/apiClient';

/**
 * Gift Card API
 * Gift cards are unified with discounts (FIXED_AMOUNT with reusable=false)
 * Uses the /api/pricing/gift-cards and /api/payments/gift-card endpoints
 */
const giftCardApi = {
  /**
   * Create a new gift card (creates a non-reusable FIXED_AMOUNT discount)
   * @param {object} data - Gift card data
   * @param {string} data.merchantId - Merchant ID
   * @param {string} data.code - Gift card code
   * @param {number} data.balanceCents - Initial balance in cents
   * @param {string} [data.expiresAt] - Expiration date (ISO string)
   * @returns {object} Created gift card (discount)
   */
  createGiftCard: async (data) => {
    // Create as a non-reusable FIXED_AMOUNT discount
    const discountData = {
      name: `Gift Card ${data.code}`,
      code: data.code,
      discountType: 'FIXED_AMOUNT',
      value: data.balanceCents / 100, // Convert cents to currency
      reusable: false,
      effectiveTo: data.expiresAt || null
    };
    const response = await apiClient.post(`/pricing/discounts?merchantId=${data.merchantId}`, discountData);
    return response.data;
  },

  /**
   * Get all gift cards for a merchant
   * @param {string} merchantId - Merchant ID
   * @returns {Array} List of gift cards
   */
  getGiftCards: async (merchantId) => {
    const response = await apiClient.get('/pricing/gift-cards', {
      params: { merchantId }
    });
    return response.data;
  },

  /**
   * Check gift card balance
   * @param {string} code - Gift card code
   * @param {string} merchantId - Merchant ID
   * @returns {object} Balance info { code, balance, isValid }
   */
  getGiftCardBalance: async (code, merchantId) => {
    const response = await apiClient.get(`/pricing/gift-cards/${code}/balance`, {
      params: { merchantId }
    });
    return response.data;
  },

  /**
   * Deactivate a gift card
   * @param {string} giftCardId - Gift card (discount) ID
   * @returns {boolean} Success
   */
  deactivateGiftCard: async (giftCardId) => {
    await apiClient.delete(`/pricing/discounts/${giftCardId}`);
    return true;
  },

  /**
   * Use gift card for payment
   * @param {string} orderId - Order ID
   * @param {string} giftCardCode - Gift card code
   * @param {number} amountCents - Amount to charge in cents
   * @param {string} merchantId - Merchant ID
   * @returns {object} Payment confirmation
   */
  payWithGiftCard: async (orderId, giftCardCode, amountCents, merchantId) => {
    const response = await apiClient.post(`/payments/gift-card/${orderId}?merchantId=${merchantId}`, {
      giftCardCode,
      amountCents
    });
    return response.data;
  }
};

export default giftCardApi;
