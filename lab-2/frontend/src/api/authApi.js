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
    const response = await apiClient.post('/auth/register', userData);
    return response.data;
}

/**
 * Map backend role to frontend role.
 * Super admin is determined by isSuperAdmin flag (username='root' in backend).
 *
 * @param {string} backendRole - The role from backend (ADMIN, MANAGER, EMPLOYEE)
 * @param {boolean} isSuperAdmin - True if user is super admin (username='root')
 * @returns {string} Frontend role ('admin' or 'employee')
 */
export function mapRole(backendRole, isSuperAdmin = false) {
    // Super admin (root) always gets admin role
    if (isSuperAdmin) {
        return 'admin';
    }

    const roleMap = {
        'SUPER_ADMIN': 'admin',  // Deprecated, kept for backwards compatibility
        'ADMIN': 'admin',
        'MANAGER': 'admin',
        'EMPLOYEE': 'employee',
    };
    return roleMap[backendRole] || 'employee';
}
