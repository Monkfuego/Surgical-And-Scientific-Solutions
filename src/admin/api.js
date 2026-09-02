/**
 * Admin API Client
 * Helper functions for communicating with the Flask backend admin APIs
 */

const API_BASE_URL = 'http://localhost:5000/api/v1';

// Get token from localStorage
const getToken = () => localStorage.getItem('authToken');

// Base fetch function with auth
async function apiFetch(endpoint, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || `API Error: ${response.status}`);
  }

  return response.json();
}

// Suppliers API
export const suppliersAPI = {
  getAll: (page = 1, limit = 20, search = '') =>
    apiFetch(`/admin/suppliers?page=${page}&limit=${limit}&q=${search}`),
  
  get: (id) => apiFetch(`/admin/suppliers/${id}`),
  
  create: (data) =>
    apiFetch('/admin/suppliers', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  update: (id, data) =>
    apiFetch(`/admin/suppliers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  
  delete: (id) =>
    apiFetch(`/admin/suppliers/${id}`, {
      method: 'DELETE',
    }),
};

// Products API
export const productsAPI = {
  getAll: (filters = {}) => {
    const params = new URLSearchParams({
      page: filters.page || 1,
      limit: filters.limit || 20,
      ...(filters.category && { category: filters.category }),
      ...(filters.subcategory && { subcategory: filters.subcategory }),
      ...(filters.supplier && { supplier: filters.supplier }),
      ...(filters.q && { q: filters.q }),
      ...(filters.availability && { availability: filters.availability }),
      ...(filters.featured && { featured: filters.featured }),
    });
    return apiFetch(`/admin/products?${params}`);
  },
  
  get: (id) => apiFetch(`/admin/products/${id}`),
  
  create: (data) =>
    apiFetch('/admin/products', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  update: (id, data) =>
    apiFetch(`/admin/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  
  delete: (id) =>
    apiFetch(`/admin/products/${id}`, {
      method: 'DELETE',
    }),
  
  uploadImages: (productId, files) => {
    const formData = new FormData();
    files.forEach(file => {
      formData.append('images', file);
    });

    const token = getToken();
    const headers = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    return fetch(`${API_BASE_URL}/admin/products/${productId}/images`, {
      method: 'POST',
      headers,
      body: formData,
    }).then(res => {
      if (!res.ok) throw new Error('Upload failed');
      return res.json();
    });
  },
  
  deleteImage: (productId, imageId) =>
    apiFetch(`/admin/products/${productId}/images/${imageId}`, {
      method: 'DELETE',
    }),
};

// Categories API (for select options)
export const categoriesAPI = {
  getAll: () => apiFetch('/categories'),
};
