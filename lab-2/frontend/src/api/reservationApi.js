import apiClient from '../utils/apiClient';

// Create a new reservation
export async function createReservation(merchantId, reservationData) {
    const response = await apiClient.post(`/reservations?merchantId=${merchantId}`, reservationData);
    return response.data;
}

// Fetch reservation by ID
export async function fetchReservationById(reservationId) {
    const response = await apiClient.get(`/reservations/${reservationId}`);
    return response.data;
}

// Fetch reservations by merchant
export async function fetchReservationsByMerchant(merchantId) {
    const response = await apiClient.get(`/reservations`, {
        params: { merchantId }
    });
    return response.data;
}

// Fetch reservations by employee (with date range)
export async function fetchReservationsByEmployee(employeeId, start, end) {
    const response = await apiClient.get(`/reservations/employee/${employeeId}`, {
        params: { start, end }
    });
    return response.data;
}

// Check employee availability
export async function checkEmployeeAvailability(employeeId, startTime, endTime) {
    const response = await apiClient.get(`/reservations/availability`, {
        params: { employeeId, startTime, endTime }
    });
    return response.data;
}

// Update reservation status
export async function updateReservationStatus(reservationId, status) {
    const response = await apiClient.patch(`/reservations/${reservationId}`, { status });
    return response.data;
}

export async function updateReservation(reservationId, data) {
    const response = await apiClient.patch(`/reservations/${reservationId}`, { data });
    return response.data;
}

// Cancel reservation
export async function cancelReservation(reservationId) {
    await apiClient.delete(`/reservations/${reservationId}`);
    return true;
}

// Generate order from reservation
export async function generateOrderFromReservation(reservationId) {
    const response = await apiClient.post(`/reservations/${reservationId}/generate-order`);
    return response.data;
}
