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

export default {
    fetchTaxes,
    fetchTaxRates, // backward compatibility
    fetchDiscounts,
    validateDiscountCode,
    computeTotals,
    fetchFees,
};
