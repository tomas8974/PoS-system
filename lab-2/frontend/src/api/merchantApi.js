import apiClient from '../utils/apiClient';

// Fetch all merchants
export async function fetchMerchants() {
    const response = await apiClient.get('/merchants');
    return response.data;
}

// Fetch merchants accessible to the current user based on their role
// SUPER_ADMIN: all merchants
// ADMIN: only merchants linked in admin_merchants table
// MANAGER/EMPLOYEE: only their own merchant
export async function fetchAccessibleMerchants() {
    const response = await apiClient.get('/merchants/accessible');
    return response.data;
}

// Fetch single merchant by ID
export async function fetchMerchantById(merchantId) {
    const response = await apiClient.get(`/merchants/${merchantId}`);
    return response.data;
}

// Create a new merchant
export async function createMerchant(merchantData) {
    const response = await apiClient.post('/merchants', merchantData);
    return response.data;
}

// Update an existing merchant
export async function updateMerchant(merchantId, merchantData) {
    const response = await apiClient.patch(`/merchants/${merchantId}`, merchantData);
    return response.data;
}

// Delete a merchant
export async function deleteMerchant(merchantId) {
    await apiClient.delete(`/merchants/${merchantId}`);
    return true;
}
