import apiClient from '../utils/apiClient';

// Fetch active taxes for merchant
// Returns: [{ id, name, type: "FLAT"|"PERCENTAGE", value, displayValue, isActive, merchantId }]
export async function fetchTaxes(merchantId) {
    const response = await apiClient.get('/pricing/taxes', {
        params: { merchantId }
    });
    return response.data;
}

// Alias for backward compatibility
export const fetchTaxRates = fetchTaxes;

// Fetch active discounts for merchant
export async function fetchDiscounts(merchantId) {
    const response = await apiClient.get('/pricing/discounts', {
        params: { merchantId }
    });
    return response.data;
}

// Validate a discount code
export async function validateDiscountCode(code) {
    const response = await apiClient.get('/pricing/discounts/validate', {
        params: { code }
    });
    return response.data;
}

// Compute totals for order items
export async function computeTotals(merchantId, items) {
    const response = await apiClient.post('/pricing/compute', items, {
        params: { merchantId }
    });
    return response.data;
}

// Fetch active fees for merchant
// Returns: [{ id, name, value (cents), displayValue, isActive, merchantId }]
export async function fetchFees(merchantId) {
    const response = await apiClient.get('/pricing/fees', {
        params: { merchantId }
    });
    return response.data;
}

// Fetch all fees (including inactive) for merchant
export async function fetchAllFees(merchantId) {
    const response = await apiClient.get('/pricing/fees/all', {
        params: { merchantId }
    });
    return response.data;
}

// Create a new fee
export async function createFee(merchantId, feeData) {
    const response = await apiClient.post('/pricing/fees', feeData, {
        params: { merchantId }
    });
    return response.data;
}

// Update a fee
export async function updateFee(feeId, feeData) {
    const response = await apiClient.put(`/pricing/fees/${feeId}`, feeData);
    return response.data;
}

// Deactivate a fee
export async function deactivateFee(feeId) {
    await apiClient.delete(`/pricing/fees/${feeId}`);
}

// ============ TAX CRUD ============

// Fetch all taxes (including inactive) for merchant
export async function fetchAllTaxes(merchantId) {
    const response = await apiClient.get('/pricing/taxes/all', {
        params: { merchantId }
    });
    return response.data;
}

// Create a new tax
export async function createTax(merchantId, taxData) {
    const response = await apiClient.post('/pricing/taxes', taxData, {
        params: { merchantId }
    });
    return response.data;
}

// Update a tax
export async function updateTax(taxId, taxData) {
    const response = await apiClient.put(`/pricing/taxes/${taxId}`, taxData);
    return response.data;
}

// Deactivate a tax
export async function deactivateTax(taxId) {
    await apiClient.delete(`/pricing/taxes/${taxId}`);
}

export default {
    fetchTaxes,
    fetchTaxRates, // backward compatibility
    fetchAllTaxes,
    createTax,
    updateTax,
    deactivateTax,
    fetchDiscounts,
    validateDiscountCode,
    computeTotals,
    fetchFees,
    fetchAllFees,
    createFee,
    updateFee,
    deactivateFee,
};
