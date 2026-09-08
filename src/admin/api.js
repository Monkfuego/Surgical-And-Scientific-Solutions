import { getHeroImages, saveHeroImages } from '../lib/heroImages';
import { CATEGORIES } from '../lib/categories';
import { getCategories, normalizeCategory, saveCategories } from '../lib/categoryStore';

/**
 * Admin API Client
 * Works with the Flask backend when available and falls back to browser storage
 * so the admin panel still works in a standalone frontend setup.
 */

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
  || (import.meta.env.PROD ? '/api/v1' : 'http://localhost:5000/api/v1');
export const MEDIA_BASE_URL = import.meta.env.VITE_MEDIA_BASE_URL
  || (import.meta.env.PROD ? '' : API_BASE_URL.replace(/\/api\/v1\/?$/, ''));
const STORAGE_KEYS = {
  users: 'sss_users',
  session: 'sss_session',
  products: 'sss_products',
  suppliers: 'sss_suppliers',
  categories: 'sss_categories',
};

const notifyProductsUpdated = () => {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('sss-products-updated'));
};

const DEFAULT_CATEGORIES = CATEGORIES.map((category, index) => normalizeCategory({ ...category, id: `cat-${index + 1}` }));

const DEFAULT_SUPPLIERS = [
  { id: 'sup-1', name: 'Medline Labs', company: 'Medline Labs', email: 'sales@medlinelabs.com', phone: '+91 99880 11223', address: 'Bengaluru', tax_id: 'TAX-ML-101', payment_terms: 'Net 30' },
  { id: 'sup-2', name: 'CarePro Devices', company: 'CarePro Devices', email: 'care@carepro.com', phone: '+91 98112 33114', address: 'Delhi', tax_id: 'TAX-CP-201', payment_terms: 'Net 45' },
  { id: 'sup-3', name: 'SteriCore', company: 'SteriCore', email: 'hello@stericore.com', phone: '+91 90000 90012', address: 'Mumbai', tax_id: 'TAX-SC-301', payment_terms: 'Net 15' },
];

const DEFAULT_PRODUCTS = [
  {
    id: 'prod-1',
    name: 'Digital Blood Pressure Monitor',
    slug: 'digital-blood-pressure-monitor',
    category_id: 'cat-1',
    category_name: 'Patient Care',
    supplier_id: 'sup-1',
    supplier: { id: 'sup-1', name: 'Medline Labs', company: 'Medline Labs' },
    subcategory: 'BP Machines — Manual & Digital',
    supplier_sku: 'BP-1001',
    short_description: 'Clinical grade digital BP monitor',
    full_description: 'Digital blood pressure monitor for hospital and clinic use.',
    pricing_type: 'fixed',
    base_price: 1800,
    moq_enabled: true,
    moq_quantity: 5,
    stock_quantity: 32,
    availability: 'In Stock',
    featured: true,
    active: true,
    attributes: [{ name: 'Display', value: 'LCD' }],
    pricing_tiers: [],
  },
  {
    id: 'prod-2',
    name: 'Surgical Gown',
    slug: 'surgical-gown',
    category_id: 'cat-3',
    category_name: 'Hospital Garments',
    supplier_id: 'sup-2',
    supplier: { id: 'sup-2', name: 'CarePro Devices', company: 'CarePro Devices' },
    subcategory: 'Gown',
    supplier_sku: 'SG-2001',
    short_description: 'Protective surgical gown',
    full_description: 'Sterile protective gown for operating rooms and clinical procedures.',
    pricing_type: 'tiered',
    base_price: null,
    moq_enabled: true,
    moq_quantity: 10,
    stock_quantity: 48,
    availability: 'In Stock',
    featured: false,
    active: true,
    attributes: [{ name: 'Material', value: 'Non-woven' }],
    pricing_tiers: [{ min_qty: 10, max_qty: 49, price: 280 }, { min_qty: 50, max_qty: null, price: 240 }],
  },
];

const getToken = () => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('authToken');
};

const readStorage = (key, fallback) => {
  if (typeof window === 'undefined') return fallback;
  try {
    const value = localStorage.getItem(key);
    if (!value) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    const parsed = JSON.parse(value);
    return parsed ?? fallback;
  } catch {
    localStorage.setItem(key, JSON.stringify(fallback));
    return fallback;
  }
};

const writeStorage = (key, value) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(value));
};

const ensureSeedStorage = () => {
  const categories = getCategories();
  const suppliers = readStorage(STORAGE_KEYS.suppliers, DEFAULT_SUPPLIERS);
  const products = readStorage(STORAGE_KEYS.products, DEFAULT_PRODUCTS);
  return { categories, suppliers, products };
};

const normalizeProductPayload = (payload) => ({
  ...payload,
  id: payload.id || `prod-${Date.now()}`,
  slug: payload.slug || payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
  category_name: payload.category_name || DEFAULT_CATEGORIES.find((cat) => cat.id === payload.category_id)?.name || 'Custom Category',
  supplier: payload.supplier || (payload.supplier_id ? { id: payload.supplier_id, name: 'Supplier' } : null),
  active: payload.active !== false,
  featured: Boolean(payload.featured),
  stock_quantity: Number(payload.stock_quantity || 0),
  base_price: payload.base_price === '' || payload.base_price === null ? null : Number(payload.base_price),
});

const mockApiFetch = async (endpoint, options = {}) => {
  const { categories, suppliers, products } = ensureSeedStorage();
  const path = endpoint.split('?')[0];
  const url = new URLSearchParams(endpoint.split('?')[1] || '');

  if (path === '/categories') {
    if (options.method === 'GET') return { data: categories };
    if (options.method === 'POST') {
      const body = JSON.parse(options.body || '{}');
      const next = normalizeCategory({ ...body, id: `cat-${Date.now()}` });
      const updated = [...categories, next];
      saveCategories(updated);
      return { data: next };
    }
  }

  if (path.startsWith('/categories/')) {
    const id = path.split('/').pop();
    if (options.method === 'PUT') {
      const body = JSON.parse(options.body || '{}');
      const updated = categories.map((category) => category.id === id ? normalizeCategory({ ...category, ...body, id }) : category);
      saveCategories(updated);
      return { data: updated.find((category) => category.id === id) };
    }
    if (options.method === 'DELETE') {
      saveCategories(categories.filter((category) => category.id !== id));
      return { data: { deleted: true } };
    }
  }

  if (path === '/admin/suppliers') {
    if (options.method === 'GET') {
      const page = Number(url.get('page') || 1);
      const limit = Number(url.get('limit') || 20);
      const q = (url.get('q') || '').toLowerCase();
      const filtered = suppliers.filter((supplier) =>
        !q || [supplier.name, supplier.company, supplier.email].join(' ').toLowerCase().includes(q)
      );
      const start = (page - 1) * limit;
      return {
        data: {
          items: filtered.slice(start, start + limit),
          pagination: {
            page,
            total: filtered.length,
            pages: Math.max(1, Math.ceil(filtered.length / limit)),
          },
        },
      };
    }

    if (options.method === 'POST') {
      const body = JSON.parse(options.body || '{}');
      const next = {
        id: `sup-${Date.now()}`,
        name: String(body.name || '').trim(),
        company: String(body.company || '').trim(),
        email: body.email || '',
        phone: body.phone || '',
        address: body.address || '',
        tax_id: body.tax_id || '',
        payment_terms: body.payment_terms || '',
      };
      if (!next.name || !next.company) {
        throw new Error('Name and company are required');
      }
      const updated = [...suppliers, next];
      writeStorage(STORAGE_KEYS.suppliers, updated);
      return { data: next };
    }
  }

  if (path.startsWith('/admin/suppliers/')) {
    const id = path.split('/').pop();
    const currentSuppliers = readStorage(STORAGE_KEYS.suppliers, DEFAULT_SUPPLIERS);
    if (options.method === 'PUT') {
      const body = JSON.parse(options.body || '{}');
      const updated = currentSuppliers.map((supplier) => supplier.id === id ? {
        ...supplier,
        ...body,
        name: String(body.name ?? supplier.name).trim(),
        company: String(body.company ?? supplier.company).trim(),
      } : supplier);
      writeStorage(STORAGE_KEYS.suppliers, updated);
      return { data: updated.find((supplier) => supplier.id === id) };
    }

    if (options.method === 'DELETE') {
      const updated = currentSuppliers.filter((supplier) => supplier.id !== id);
      writeStorage(STORAGE_KEYS.suppliers, updated);
      return { data: { deleted: true } };
    }
  }

  if (path === '/admin/products') {
    if (options.method === 'GET') {
      const page = Number(url.get('page') || 1);
      const limit = Number(url.get('limit') || 20);
      const q = (url.get('q') || '').toLowerCase();
      const category = url.get('category') || '';
      const supplier = url.get('supplier') || '';
      const availability = url.get('availability') || '';
      let filtered = [...products];

      if (q) filtered = filtered.filter((product) => [product.name, product.subcategory, product.short_description].join(' ').toLowerCase().includes(q));
      if (category) filtered = filtered.filter((product) => product.category_id === category || product.category === category || product.category_name === category);
      if (supplier) filtered = filtered.filter((product) => product.supplier_id === supplier || product.supplier?.id === supplier);
      if (availability) filtered = filtered.filter((product) => product.availability === availability);

      const start = (page - 1) * limit;
      return {
        data: {
          items: filtered.slice(start, start + limit),
          pagination: {
            page,
            total: filtered.length,
            pages: Math.max(1, Math.ceil(filtered.length / limit)),
          },
        },
      };
    }

    if (options.method === 'POST') {
      const body = JSON.parse(options.body || '{}');
      const next = normalizeProductPayload({ ...body, category_name: categories.find((cat) => cat.id === body.category_id)?.name || body.category_name || 'Category' });
      const updated = [...products, next];
      writeStorage(STORAGE_KEYS.products, updated);
      notifyProductsUpdated();
      return { data: next };
    }
  }

  if (path.startsWith('/admin/products/')) {
    const id = path.split('/').filter(Boolean).pop();
    const currentProducts = readStorage(STORAGE_KEYS.products, DEFAULT_PRODUCTS);

    if (options.method === 'PUT') {
      const body = JSON.parse(options.body || '{}');
      const updated = currentProducts.map((product) => product.id === id ? normalizeProductPayload({ ...product, ...body, category_name: categories.find((cat) => cat.id === body.category_id)?.name || body.category_name || product.category_name }) : product);
      writeStorage(STORAGE_KEYS.products, updated);
      notifyProductsUpdated();
      return { data: updated.find((product) => product.id === id) };
    }

    if (options.method === 'DELETE') {
      const updated = currentProducts.filter((product) => product.id !== id);
      writeStorage(STORAGE_KEYS.products, updated);
      notifyProductsUpdated();
      return { data: { deleted: true } };
    }
  }

  return { data: {} };
};

async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      throw new Error(errorBody.message || `API Error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    if (endpoint.split('?')[0].startsWith('/auth/')) {
      throw error;
    }
    if (token && (endpoint.split('?')[0].startsWith('/admin/') || endpoint.split('?')[0].startsWith('/settings/admin/'))) {
      throw error;
    }
    try {
      return await mockApiFetch(endpoint, options);
    } catch (fallbackError) {
      const path = endpoint.split('?')[0];
      if (path === '/categories') return { data: [] };
      if (path === '/admin/suppliers' || path === '/admin/products') {
        return { data: { items: [], pagination: { page: 1, total: 0, pages: 1 } } };
      }
      throw fallbackError;
    }
  }
}

function uploadWithProgress(endpoint, body, onProgress, headers = {}) {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', `${API_BASE_URL}${endpoint}`);
    Object.entries(headers).forEach(([key, value]) => request.setRequestHeader(key, value));
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100));
    };
    request.onload = () => {
      let payload = {};
      try { payload = JSON.parse(request.responseText || '{}'); } catch { payload = {}; }
      if (request.status >= 200 && request.status < 300) resolve(payload);
      else reject(new Error(payload.message || 'Upload failed'));
    };
    request.onerror = () => reject(new Error('Upload failed'));
    request.send(body);
  });
}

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

  uploadLogo: (id, file, onProgress) => {
    const body = new FormData();
    body.append('logo', file);
    const token = getToken();
    return uploadWithProgress(`/admin/suppliers/${id}/logo`, body, onProgress, token ? { Authorization: `Bearer ${token}` } : {});
  },

  delete: (id) =>
    apiFetch(`/admin/suppliers/${id}`, {
      method: 'DELETE',
    }),
};

export const dashboardAPI = {
  getStats: () => apiFetch('/admin/dashboard/stats'),
};

export const settingsAPI = {
  getPublic: () => apiFetch('/settings/public'),
  uploadBrochure: (file, onProgress) => {
    const body = new FormData();
    body.append('brochure', file);
    return uploadWithProgress('/settings/admin/brochure', body, onProgress, getToken() ? { Authorization: `Bearer ${getToken()}` } : {});
  },
};

export const authAPI = {
  login: (email, password) =>
    apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (data) =>
    apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  verifyEmail: (email, code) =>
    apiFetch('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ email, code }),
    }),
  resendVerification: (email) =>
    apiFetch('/auth/resend-verification', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  google: (credential) =>
    apiFetch('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    }),
  me: () => apiFetch('/auth/me'),
  forgotPassword: (email) => apiFetch('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (token, password) => apiFetch('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) }),
};

export const productsAPI = {
  getAll: (filters = {}) => {
    const params = new URLSearchParams({
      page: String(filters.page || 1),
      limit: String(filters.limit || 20),
      ...(filters.category && { category: filters.category }),
      ...(filters.subcategory && { subcategory: filters.subcategory }),
      ...(filters.supplier && { supplier: filters.supplier }),
      ...(filters.q && { q: filters.q }),
      ...(filters.availability && { availability: filters.availability }),
      ...(filters.featured && { featured: String(filters.featured) }),
      ...(filters.availability && { availability: filters.availability }),
    });
    return apiFetch(`/admin/products?${params.toString()}`);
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

  uploadImages: (productId, files, onProgress) => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('images', file);
    });

    const token = getToken();
    const headers = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    return uploadWithProgress(`/admin/products/${productId}/images`, formData, onProgress, headers).catch((error) => {
      if (token) throw error;
      const currentProducts = readStorage(STORAGE_KEYS.products, DEFAULT_PRODUCTS);
      const updatedProducts = currentProducts.map((product) =>
        product.id === productId
          ? {
              ...product,
              images: [...(product.images || []), ...Array.from(files).map((file) => ({ id: `img-${Date.now()}-${Math.random()}`, url: URL.createObjectURL(file) }))],
            }
          : product
      );
      writeStorage(STORAGE_KEYS.products, updatedProducts);
      notifyProductsUpdated();
      return { data: { images: updatedProducts.find((product) => product.id === productId)?.images || [] } };
    });
  },

  deleteImage: (productId, imageId) =>
    apiFetch(`/admin/products/${productId}/images/${imageId}`, {
      method: 'DELETE',
    }),
};

export const enquiriesAPI = {
  submit: (data) =>
    apiFetch('/enquiries', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getAll: (filters = {}) => {
    const params = new URLSearchParams({
      page: String(filters.page || 1),
      limit: String(filters.limit || 20),
      ...(filters.status && { status: filters.status }),
    });
    return apiFetch(`/enquiries?${params.toString()}`);
  },

  syncMailbox: () =>
    apiFetch('/enquiries/sync', {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  get: (id) => apiFetch(`/enquiries/${id}`),

  updateStatus: (id, status) =>
    apiFetch(`/enquiries/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),

  reply: (id, message) =>
    apiFetch(`/enquiries/${id}/reply`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
};

export const publicProductsAPI = {
  getAll: (filters = {}) => {
    const params = new URLSearchParams({
      page: String(filters.page || 1),
      limit: String(filters.limit || 100),
      ...(filters.category && { category: filters.category }),
      ...(filters.subcategory && { subcategory: filters.subcategory }),
      ...(filters.q && { q: filters.q }),
      ...(filters.featured && { featured: String(filters.featured) }),
      ...(filters.supplier && { supplier: filters.supplier }),
      ...(filters.availability && { availability: filters.availability }),
      ...(filters.min_price && { min_price: String(filters.min_price) }),
      ...(filters.max_price && { max_price: String(filters.max_price) }),
      ...(filters.sort && { sort: filters.sort }),
    });
    return apiFetch(`/products?${params.toString()}`);
  },
};

export const categoriesAPI = {
  getAll: async () => {
    const response = await apiFetch('/categories');
    return Array.isArray(response?.data) && response.data.length
      ? response
      : { data: getCategories() };
  },
  create: (data) => apiFetch('/categories', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => apiFetch(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id) => apiFetch(`/categories/${id}`, { method: 'DELETE' }),
};

export const heroAPI = {
  getAll: () => Promise.resolve({ data: getHeroImages() }),
  saveAll: (images) => {
    saveHeroImages(images);
    return { data: images };
  },
};
