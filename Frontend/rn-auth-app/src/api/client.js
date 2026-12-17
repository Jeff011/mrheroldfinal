import { Platform } from 'react-native';

// Replace with your PC's local IPv4 address (from `ipconfig`) when testing on a physical phone via Expo Go
const LAN_API_BASE_URL = 'http://192.168.0.189:8000/api';

export const API_BASE_URL =
  Platform.OS === 'web'
    ? 'http://localhost:8000/api'
    : LAN_API_BASE_URL;

export async function apiRequest(endpoint, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new Error('Network error: Cannot reach Laravel API. Check your server and connection.');
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const firstFieldError = data.errors
      ? Object.values(data.errors).flat()[0]
      : null;
    const message =
      firstFieldError ||
      data.message ||
      `Request failed (HTTP ${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

export const authApi = {
  register: (payload) =>
    apiRequest('/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload) =>
    apiRequest('/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  me: () => apiRequest('/user', { method: 'GET' }),
  logout: () => apiRequest('/logout', { method: 'POST' }),
};

export const notesApi = {
  getAll: () => apiRequest('/notes', { method: 'GET' }),
  getById: (id) => apiRequest(`/notes/${id}`, { method: 'GET' }),
  create: (payload) =>
    apiRequest('/notes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id, payload, method = 'PATCH') =>
    apiRequest(`/notes/${id}`, {
      method,
      body: JSON.stringify(payload),
    }),
  remove: (id) =>
    apiRequest(`/notes/${id}`, {
      method: 'DELETE',
    }),
};