import apiClient from '../utils/apiClient';

// Fetch active tax rates for merchant
export async function fetchTaxRates(merchantId) {
    const response = await apiClient.get('/pricing/tax-rates', {
        params: { merchantId }
    });
    return response.data;
}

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

export default {
    fetchTaxRates,
    fetchDiscounts,
    validateDiscountCode,
    computeTotals,
};
