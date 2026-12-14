/**
 * The single place where the frontend talks to the backend.
 * - The API base URL comes from VITE_API_URL (see .env.example).
 * - The JWT saved at login is sent automatically in the Authorization header.
 * - Errors are thrown as ApiError with the message sent by the server.
 */

export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
export const TOKEN_KEY = 'veva_token';

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/** Low-level request helper used by every function below. */
async function request(path, { method = 'GET', body, params } = {}) {
  const url = new URL(`${API_URL}/api${path}`);
  // Add query string parameters, skipping empty values.
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
    });
  }

  const headers = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // Network error, server down, or Render free instance still waking up.
    throw new ApiError('Cannot reach the server. Please check your connection and try again.', 0);
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    // Expired / invalid token: tell AuthContext to log the user out.
    if (response.status === 401 && token) {
      window.dispatchEvent(new Event('auth:expired'));
    }
    throw new ApiError(data.error || `Request failed (${response.status})`, response.status, data.details);
  }
  return data;
}

// ---------- Auth ----------
export const authApi = {
  signup: (payload) => request('/auth/signup', { method: 'POST', body: payload }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }),
  me: () => request('/auth/me'),
};

// ---------- Products ----------
export const productsApi = {
  list: (params) => request('/products', { params }),
  get: (id) => request(`/products/${id}`),
  create: (payload) => request('/products', { method: 'POST', body: payload }),
  update: (id, payload) => request(`/products/${id}`, { method: 'PUT', body: payload }),
  remove: (id) => request(`/products/${id}`, { method: 'DELETE' }),
};

// ---------- Categories ----------
export const categoriesApi = {
  list: () => request('/categories'),
  create: (payload) => request('/categories', { method: 'POST', body: payload }),
  update: (id, payload) => request(`/categories/${id}`, { method: 'PUT', body: payload }),
  remove: (id) => request(`/categories/${id}`, { method: 'DELETE' }),
};

// ---------- Orders ----------
export const ordersApi = {
  create: (payload) => request('/orders', { method: 'POST', body: payload }),
  mine: () => request('/orders/my'),
  get: (id) => request(`/orders/${id}`),
  cancel: (id) => request(`/orders/${id}/cancel`, { method: 'PATCH' }),
  all: (params) => request('/orders', { params }),
  updateStatus: (id, status) => request(`/orders/${id}/status`, { method: 'PATCH', body: { status } }),
};

// ---------- Users ----------
export const usersApi = {
  updateMe: (payload) => request('/users/me', { method: 'PUT', body: payload }),
  list: () => request('/users'),
  changeRole: (id, role) => request(`/users/${id}/role`, { method: 'PATCH', body: { role } }),
  remove: (id) => request(`/users/${id}`, { method: 'DELETE' }),
};

// ---------- Admin ----------
export const adminApi = {
  stats: () => request('/admin/stats'),
};
