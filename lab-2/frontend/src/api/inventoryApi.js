import apiClient from '../utils/apiClient';

// Fetch all stock items for a merchant
export async function fetchStockByMerchant(merchantId) {
    const response = await apiClient.get('/inventory', {
        params: { merchantId }
    });
    return response.data;
}

// Fetch stock for a specific product
export async function fetchStockByProduct(productId) {
    const response = await apiClient.get(`/inventory/product/${productId}`);
    return response.data;
}

// Check if product has sufficient stock
export async function checkStockAvailability(productId, quantity) {
    const response = await apiClient.get(`/inventory/product/${productId}/availability`, {
        params: { quantity }
    });
    return response.data;
}

// Update stock quantity
export async function updateStock(productId, quantityOnHand) {
    const response = await apiClient.patch(`/inventory/product/${productId}`, {
        quantityOnHand
    });
    return response.data;
}

// Restock product (add quantity to existing stock)
export async function restockProduct(productId, quantity) {
    const response = await apiClient.post('/inventory/restock', null, {
        params: { productId, quantity }
    });
    return response.data;
}

// Create stock item for a product
export async function createStockItem(productId, merchantId) {
    const response = await apiClient.post(`/inventory/${productId}/${merchantId}`);
    return response.data;
}
