import apiClient from '../utils/apiClient';

// Fetch all users
export async function fetchUsers() {
    const response = await apiClient.get('/users');
    return response.data;
}

// Fetch single user by ID
export async function fetchUserById(userId) {
    const response = await apiClient.get(`/users/${userId}`);
    return response.data;
}

// Fetch users by merchant
export async function fetchUsersByMerchant(merchantId) {
    const response = await apiClient.get(`/users/merchant/${merchantId}`);
    return response.data;
}

// Create a new user
export async function createUser(userData) {
    const response = await apiClient.post('/users', userData);
    return response.data;
}

// Update an existing user
export async function updateUser(userId, userData) {
    const response = await apiClient.patch(`/users/${userId}`, userData);
    return response.data;
}

// Delete a user
export async function deleteUser(userId) {
    await apiClient.delete(`/users/${userId}`);
    return true;
}
