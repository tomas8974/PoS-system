import apiClient from '../utils/apiClient';

export async function loginUser(email, password) {
    const response = await apiClient.post('/auth/login', { email, password });
    return response.data;
}

export async function refreshToken(refreshToken) {
    const response = await apiClient.post('/auth/refresh', { refreshToken });
    return response.data;
}

export async function registerUser(userData) {
    const response = await apiClient.post('/users', userData);
    return response.data;
}

// Map backend role to frontend role
export function mapRole(backendRole) {
    const roleMap = {
        'SUPER_ADMIN': 'admin',  // Super admin has admin privileges
        'ADMIN': 'admin',
        'MANAGER': 'admin',
        'EMPLOYEE': 'employee',
    };
    return roleMap[backendRole] || 'employee';
}
