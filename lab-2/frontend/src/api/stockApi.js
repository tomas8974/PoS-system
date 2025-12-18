import apiClient from '../utils/apiClient';

/**
 * Stock/Inventory API
 * PRO plan feature - inventory tracking
 */
const stockApi = {
  /**
   * Get all stock items for a merchant
   * @param {string} merchantId - Merchant ID
   * @returns {Array} List of stock items
   */
  getStockByMerchant: async (merchantId) => {
    const response = await apiClient.get('/inventory', {
      params: { merchantId }
    });
    return response.data;
  },

  /**
   * Get stock for a specific product
   * @param {string} productId - Product ID
   * @returns {object} Stock item
   */
  getStockByProduct: async (productId) => {
    const response = await apiClient.get(`/inventory/product/${productId}`);
    return response.data;
  },

  /**
   * Restock/add quantity to a product
   * @param {string} productId - Product ID
   * @param {number} quantity - Quantity to add
   * @returns {void}
   */
  restockItem: async (productId, quantity) => {
    await apiClient.post('/inventory/restock', null, {
      params: { productId, quantity }
    });
  },

  /**
   * Update stock (set new quantity)
   * @param {string} productId - Product ID
   * @param {object} data - Update data { quantityOnHand }
   * @returns {object} Updated stock item
   */
  updateStock: async (productId, data) => {
    const response = await apiClient.patch(`/inventory/product/${productId}`, data);
    return response.data;
  },

  /**
   * Check availability
   * @param {string} productId - Product ID
   * @param {number} quantity - Quantity to check
   * @returns {boolean} True if available
   */
  checkAvailability: async (productId, quantity) => {
    const response = await apiClient.get(`/inventory/product/${productId}/availability`, {
      params: { quantity }
    });
    return response.data;
  },

  /**
   * Create stock item for a product
   * @param {string} productId - Product ID
   * @param {string} merchantId - Merchant ID
   * @returns {object} Created stock item
   */
  createStock: async (productId, merchantId) => {
    const response = await apiClient.post(`/inventory/${productId}/${merchantId}`);
    return response.data;
  }
};

export default stockApi;
