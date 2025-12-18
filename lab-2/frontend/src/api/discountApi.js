import apiClient from '../utils/apiClient';

/**
 * Unified Discount API
 * Handles both regular discounts and gift cards (FIXED_AMOUNT with reusable=false)
 */
const discountApi = {
  /**
   * Get all discounts for a merchant
   * @param {string} merchantId - Merchant ID
   * @returns {Array} List of discounts
   */
  getDiscounts: async (merchantId) => {
    const response = await apiClient.get('/pricing/discounts', {
      params: { merchantId }
    });
    return response.data;
  },

  /**
   * Create a new discount
   * @param {object} data - Discount data
   * @param {string} merchantId - Merchant ID
   * @returns {object} Created discount
   */
  createDiscount: async (data, merchantId) => {
    const response = await apiClient.post(`/pricing/discounts?merchantId=${merchantId}`, data);
    return response.data;
  },

  /**
   * Create a gift card (convenience wrapper)
   * @param {string} merchantId - Merchant ID
   * @param {string} code - Gift card code
   * @param {number} valueCents - Value in cents
   * @param {string} [expiresAt] - Expiration date
   * @returns {object} Created gift card
   */
  createGiftCard: async (merchantId, code, valueCents, expiresAt = null) => {
    const data = {
      name: `Gift Card ${code}`,
      code: code,
      discountType: 'FIXED_AMOUNT',
      value: valueCents / 100,
      reusable: false,
      effectiveTo: expiresAt
    };
    const response = await apiClient.post(`/pricing/discounts?merchantId=${merchantId}`, data);
    return response.data;
  },

  /**
   * Check discount/gift card balance
   * @param {string} code - Discount code
   * @param {string} merchantId - Merchant ID
   * @returns {object} Balance info
   */
  getBalance: async (code, merchantId) => {
    const response = await apiClient.get(`/pricing/discounts/${code}/balance`, {
      params: { merchantId }
    });
    return response.data;
  },

  /**
   * Deactivate a discount
   * @param {string} discountId - Discount ID
   * @returns {boolean} Success
   */
  deactivateDiscount: async (discountId) => {
    await apiClient.delete(`/pricing/discounts/${discountId}`);
    return true;
  },

  /**
   * Validate a discount code
   * @param {string} code - Discount code
   * @returns {object} Validation result
   */
  validateCode: async (code) => {
    const response = await apiClient.get('/pricing/discounts/validate', {
      params: { code }
    });
    return response.data;
  }
};

export default discountApi;
