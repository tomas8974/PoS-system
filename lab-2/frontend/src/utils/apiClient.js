import axios from 'axios';

const apiClient = axios.create({
    baseURL: '/api',
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor to add JWT token to headers
apiClient.interceptors.request.use(
    (config) => {
        const authData = localStorage.getItem('app_auth');
        if (authData) {
            try {
                const { accessToken } = JSON.parse(authData);
                if (accessToken) {
                    config.headers.Authorization = `Bearer ${accessToken}`;
                }
            } catch (e) {
                console.error('Error parsing auth data:', e);
            }
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor to handle token refresh on 401
apiClient.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        // If 401 and not already retrying
        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;

            try {
                const authData = localStorage.getItem('app_auth');
                if (authData) {
                    const { refreshToken } = JSON.parse(authData);
                    if (refreshToken) {
                        // Try to refresh the token
                        const response = await axios.post(`${apiClient.defaults.baseURL}/auth/refresh`, {
                            refreshToken,
                        });

                        const { accessToken: newAccessToken, refreshToken: newRefreshToken } = response.data;

                        // Update stored tokens
                        const currentAuth = JSON.parse(localStorage.getItem('app_auth'));
                        localStorage.setItem('app_auth', JSON.stringify({
                            ...currentAuth,
                            accessToken: newAccessToken,
                            refreshToken: newRefreshToken,
                        }));

                        // Retry the original request with new token
                        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
                        return apiClient(originalRequest);
                    }
                }
            } catch (refreshError) {
                // Refresh failed, clear auth and redirect to login
                localStorage.removeItem('app_auth');
                localStorage.removeItem('app_user');
                window.location.href = '/';
                return Promise.reject(refreshError);
            }
        }

        // If 403 or other errors, just reject
        return Promise.reject(error);
    }
);

export default apiClient;
