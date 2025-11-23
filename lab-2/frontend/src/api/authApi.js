const API_BASE = '/api/auth';

export async function loginUser(email, password) {
    const response = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Login failed' }));
        throw new Error(error.message || 'Invalid credentials');
    }

    return response.json();
}

// Map backend role to frontend role
export function mapRole(backendRole) {
    const roleMap = {
        'OWNER': 'admin',
        'MANAGER': 'admin',
        'EMPLOYEE': 'employee',
        'USER': 'user',
    };
    return roleMap[backendRole] || 'user';
}
