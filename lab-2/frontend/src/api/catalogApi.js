import apiClient from '../utils/apiClient';

// ---------- PRODUCTS ----------

export async function fetchProducts(merchantId) {
    const response = await apiClient.get(`/catalog/products`, {
        params: merchantId ? { merchantId } : {}
    });
    return response.data;
}

export async function fetchProductById(productId) {
    const response = await apiClient.get(`/catalog/products/${productId}`);
    return response.data;
}

export async function createProduct(merchantId, productData) {
    const response = await apiClient.post(`/catalog/products?merchantId=${merchantId}`, productData);
    return response.data;
}

export async function updateProduct(productId, productData) {
    const response = await apiClient.patch(`/catalog/products/${productId}`, productData);
    return response.data;
}

export async function deleteProduct(productId) {
    await apiClient.delete(`/products/${productId}`);
    return true;
}

// ---------- PRODUCT VARIATIONS ----------

export async function fetchProductVariations(productId) {
    const response = await apiClient.get(`/catalog/products/${productId}/variations`);
    return response.data;
}

export async function createProductVariation(productId, variationData) {
    const response = await apiClient.post(`/catalog/products/${productId}/variations`, variationData);
    return response.data;
}

// ---------- SERVICES ----------

export async function fetchServices(merchantId) {
    const response = await apiClient.get(`/catalog/services`, {
        params: merchantId ? { merchantId } : {}
    });
    return response.data;
}

export async function fetchServiceById(serviceId) {
    const response = await apiClient.get(`/catalog/services/${serviceId}`);
    return response.data;
}

export async function createService(serviceData) {
    const response = await apiClient.post('/catalog/services', serviceData);
    return response.data;
}

export async function updateService(serviceId, serviceData) {
    const response = await apiClient.patch(`/catalog/services/${serviceId}`, serviceData);
    return response.data;
}

export async function deleteService(serviceId) {
    await apiClient.delete(`/catalog/services/${serviceId}`);
    return true;
}
