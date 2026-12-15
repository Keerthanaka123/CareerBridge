import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token automatically on outgoing requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cb_token') || sessionStorage.getItem('cb_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle expired session globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const code = error?.response?.data?.code;
    if (status === 401 && code === 'TOKEN_EXPIRED') {
      localStorage.removeItem('cb_token');
      sessionStorage.removeItem('cb_token');
      localStorage.removeItem('cb_user');
      sessionStorage.removeItem('cb_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login?expired=1';
      }
    }
    return Promise.reject(error);
  }
);

export const getBackendOrigin = () => {
  return API_BASE_URL.replace(/\/api\/?$/, '');
};

export default api;
