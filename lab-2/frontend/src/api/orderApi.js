import apiClient from '../utils/apiClient';

// Fetch all orders
export async function fetchOrders(merchantId) {
    const response = await apiClient.get('/orders', {
        params: merchantId ? { merchantId } : {}
    });
    return response.data;
}

// Fetch single order by ID
export async function fetchOrderById(orderId) {
    const response = await apiClient.get(`/orders/${orderId}`);
    return response.data;
}

// Create a new order
export async function createOrder(merchantId, userId, orderData) {
    const response = await apiClient.post('/orders', orderData, {
        params: { merchantId, userId }
    });
    return response.data;
}

// Update an existing order
export async function updateOrder(orderId, orderData) {
    const response = await apiClient.patch(`/orders/${orderId}`, orderData);
    return response.data;
}

// Update order status
export async function updateOrderStatus(orderId, status) {
    const response = await apiClient.patch(`/orders/${orderId}/status`, { status });
    return response.data;
}

// Close order
export async function closeOrder(orderId) {
    const response = await apiClient.post(`/orders/${orderId}/close`);
    return response.data;
}

// Cancel order
export async function cancelOrder(orderId) {
    const response = await apiClient.post(`/orders/${orderId}/cancel`);
    return response.data;
}

// Add order line
export async function addOrderLine(orderId, merchantId, lineData) {
    const response = await apiClient.post(`/orders/${merchantId}/${orderId}/lines`, lineData);
    return response.data;
}

// Remove order line
export async function removeOrderLine(orderId, lineId) {
    await apiClient.delete(`/orders/${orderId}/lines/${lineId}`);
    return true;
}

// Apply tip to order
export async function applyTip(orderId, tipData) {
    const response = await apiClient.patch(`/orders/${orderId}/tip`, tipData);
    return response.data;
}

// Apply discount to order
export async function applyDiscount(orderId, discountData) {
    const response = await apiClient.patch(`/orders/${orderId}/discount`, discountData);
    return response.data;
}

// Update order line quantity
export async function updateOrderLine(orderId, lineId, lineData) {
    const response = await apiClient.patch(`/orders/${orderId}/lines/${lineId}`, lineData);
    return response.data;
}

// Fetch active (OPEN) orders
export async function fetchActiveOrders(merchantId, page = 0, size = 20) {
    const response = await apiClient.get('/orders/active', {
        params: { merchantId, page, size }
    });
    return response.data;
}

// Fetch order history (CLOSED, CANCELLED, REFUNDED)
export async function fetchOrderHistory(merchantId, page = 0, size = 20) {
    const response = await apiClient.get('/orders/history', {
        params: { merchantId, page, size }
    });
    return response.data;
}

// Refund a closed order
export async function refundOrder(orderId) {
    const response = await apiClient.post(`/orders/${orderId}/refund`);
    return response.data;
}

// ============ TAX MANAGEMENT ============

// Apply taxes to entire order
// taxIds: array of tax UUIDs
export async function applyOrderTaxes(orderId, taxIds) {
    const response = await apiClient.post(`/orders/${orderId}/taxes`, { taxIds });
    return response.data;
}

// Remove a tax from order
export async function removeOrderTax(orderId, taxId) {
    const response = await apiClient.delete(`/orders/${orderId}/taxes/${taxId}`);
    return response.data;
}

// Apply taxes to a specific order line
export async function applyLineTaxes(orderId, lineId, taxIds) {
    const response = await apiClient.post(`/orders/${orderId}/lines/${lineId}/taxes`, { taxIds });
    return response.data;
}

// Remove a tax from order line
export async function removeLineTax(orderId, lineId, taxId) {
    const response = await apiClient.delete(`/orders/${orderId}/lines/${lineId}/taxes/${taxId}`);
    return response.data;
}

// ============ FEE MANAGEMENT ============

// Apply fees to order
// feeIds: array of fee UUIDs
export async function applyOrderFees(orderId, feeIds) {
    const response = await apiClient.post(`/orders/${orderId}/fees`, { feeIds });
    return response.data;
}

// Remove a fee from order
export async function removeOrderFee(orderId, feeId) {
    const response = await apiClient.delete(`/orders/${orderId}/fees/${feeId}`);
    return response.data;
}
