import apiClient from '../utils/apiClient';

// ---------- PRODUCTS ----------

export async function fetchProducts(merchantId) {
    const response = await apiClient.get(`/products`, {
        params: merchantId ? { merchantId } : {}
    });
    return response.data;
}

export async function fetchProductById(productId) {
    const response = await apiClient.get(`/products/${productId}`);
    return response.data;
}

export async function createProduct(productData) {
    const response = await apiClient.post('/products', productData);
    return response.data;
}

export async function updateProduct(productId, productData) {
    const response = await apiClient.patch(`/products/${productId}`, productData);
    return response.data;
}

export async function deleteProduct(productId) {
    await apiClient.delete(`/products/${productId}`);
    return true;
}

// ---------- PRODUCT VARIATIONS ----------

export async function fetchProductVariations(productId) {
    const response = await apiClient.get(`/products/${productId}/variations`);
    return response.data;
}

export async function createProductVariation(productId, variationData) {
    const response = await apiClient.post(`/products/${productId}/variations`, variationData);
    return response.data;
}

// ---------- SERVICES ----------

export async function fetchServices(merchantId) {
    const response = await apiClient.get(`/services`, {
        params: merchantId ? { merchantId } : {}
    });
    return response.data;
}

export async function fetchServiceById(serviceId) {
    const response = await apiClient.get(`/services/${serviceId}`);
    return response.data;
}

export async function createService(serviceData) {
    const response = await apiClient.post('/services', serviceData);
    return response.data;
}

export async function updateService(serviceId, serviceData) {
    const response = await apiClient.patch(`/services/${serviceId}`, serviceData);
    return response.data;
}

export async function deleteService(serviceId) {
    await apiClient.delete(`/services/${serviceId}`);
    return true;
}
