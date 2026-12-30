import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

let refreshing: Promise<string | null> | null = null;

/** Clear the stored session and send the user to log in, coming back to this page afterwards */
function endSession() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
  try {
    document.cookie = 'accessToken=; path=/; max-age=0';
    document.cookie = 'user=; path=/; max-age=0';
  } catch {
    /* ignore */
  }
  const here = window.location.pathname + window.location.search;
  if (!window.location.pathname.startsWith('/login')) {
    window.location.href = `/login?redirect=${encodeURIComponent(here)}`;
  }
}

async function doRefresh(): Promise<string | null> {
  const refreshToken = localStorage.getItem('refreshToken');
  if (!refreshToken) return null;
  try {
    const { data } = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken });
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    try {
      const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toUTCString();
      document.cookie = `accessToken=${data.accessToken}; path=/; expires=${expires}`;
    } catch {
      /* ignore */
    }
    return data.accessToken;
  } catch (err) {
    // Refresh tokens rotate: another tab may have refreshed first. Use its token if so.
    const latest = localStorage.getItem('refreshToken');
    if (latest && latest !== refreshToken) return localStorage.getItem('accessToken');
    endSession();
    throw err;
  }
}

/**
 * Get a new access token. Concurrent callers share one request, because the backend rotates
 * the refresh token and a second parallel refresh would be rejected.
 */
export function refreshAccessToken(): Promise<string | null> {
  if (!refreshing) refreshing = doRefresh().finally(() => (refreshing = null));
  return refreshing;
}

// Response interceptor: on 401, refresh once and retry the request
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    // A 401 from these means bad credentials, not an expired session
    const isAuthCall = /\/auth\/(refresh|login|register|google)\b/.test(originalRequest?.url || '');

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isAuthCall) {
      originalRequest._retry = true;
      const accessToken = await refreshAccessToken().catch(() => null);
      if (accessToken) {
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
