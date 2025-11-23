const API_BASE = '/api/merchants';

// Get auth header from localStorage
function getAuthHeader() {
    const user = localStorage.getItem('app_user');
    if (user) {
        const parsed = JSON.parse(user);
        if (parsed.token) {
            return { 'Authorization': `Bearer ${parsed.token}` };
        }
    }
    return {};
}

// Fetch all merchants
export async function fetchMerchants() {
    const response = await fetch(API_BASE, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            ...getAuthHeader(),
        },
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Failed to fetch merchants' }));
        throw new Error(error.message || 'Failed to fetch merchants');
    }

    return response.json();
}

// Fetch single merchant by ID
export async function fetchMerchantById(merchantId) {
    const response = await fetch(`${API_BASE}/${merchantId}`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            ...getAuthHeader(),
        },
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Failed to fetch merchant' }));
        throw new Error(error.message || 'Failed to fetch merchant');
    }

    return response.json();
}

// Create a new merchant
export async function createMerchant(merchantData) {
    const response = await fetch(API_BASE, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...getAuthHeader(),
        },
        body: JSON.stringify(merchantData),
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Failed to create merchant' }));
        throw new Error(error.message || 'Failed to create merchant');
    }

    return response.json();
}

// Update an existing merchant
export async function updateMerchant(merchantId, merchantData) {
    const response = await fetch(`${API_BASE}/${merchantId}`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
            ...getAuthHeader(),
        },
        body: JSON.stringify(merchantData),
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Failed to update merchant' }));
        throw new Error(error.message || 'Failed to update merchant');
    }

    return response.json();
}

// Delete a merchant
export async function deleteMerchant(merchantId) {
    const response = await fetch(`${API_BASE}/${merchantId}`, {
        method: 'DELETE',
        headers: {
            'Content-Type': 'application/json',
            ...getAuthHeader(),
        },
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Failed to delete merchant' }));
        throw new Error(error.message || 'Failed to delete merchant');
    }

    return true;
}
