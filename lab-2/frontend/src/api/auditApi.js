import apiClient from '../utils/apiClient';

// Fetch action logs for a merchant (paginated)
export async function fetchLogs(merchantId, options = {}) {
    const { page = 0, size = 20, actionType } = options;
    const params = { merchantId, page, size };
    if (actionType) {
        params.actionType = actionType;
    }
    const response = await apiClient.get('/audit/logs', { params });
    return response.data;
}

// Fetch all logs (super admin only)
export async function fetchAllLogs(options = {}) {
    const { page = 0, size = 20 } = options;
    const response = await apiClient.get('/audit/logs/all', {
        params: { page, size }
    });
    return response.data;
}

// Fetch single log by ID
export async function fetchLogById(logId) {
    const response = await apiClient.get(`/audit/logs/${logId}`);
    return response.data;
}

// Fetch available action types for filtering
export async function fetchActionTypes() {
    const response = await apiClient.get('/audit/action-types');
    return response.data;
}

// Fetch available target types for filtering
export async function fetchTargetTypes() {
    const response = await apiClient.get('/audit/target-types');
    return response.data;
}
