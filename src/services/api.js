import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api/v1';

export const TOKEN_KEYS = {
  superadmin: {
    access: 'viztags_superadmin_token',
    refresh: 'viztags_superadmin_refresh_token',
    user: 'viztags_superadmin_user',
  },
  admin: {
    access: 'viztags_admin_token',
    refresh: 'viztags_admin_refresh_token',
    user: 'viztags_admin_user',
  },
  client: {
    access: 'viztags_client_token',
    refresh: 'viztags_client_refresh_token',
    user: 'viztags_client_user',
  },
};

export function getActivePanelRole() {
  const path = window.location.pathname;
  if (path.startsWith('/superadmin')) return 'superadmin';
  if (path.startsWith('/admin')) return 'admin';
  if (path.startsWith('/client')) {
    if (localStorage.getItem(TOKEN_KEYS.client.access)) return 'client';
    if (localStorage.getItem(TOKEN_KEYS.admin.access)) return 'admin';
    return 'client';
  }
  return 'client';
}

const api = axios.create({
  baseURL: API_URL,
  timeout: 25000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const role = config._panelRole || getActivePanelRole();
  const keys = TOKEN_KEYS[role];

  if (!config.headers.Authorization && keys) {
    const token = localStorage.getItem(keys.access);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  if (role === 'admin') {
    const activeClientId = localStorage.getItem('viztags_admin_active_client_id');
    if (activeClientId) {
      config.headers['x-client-id'] = activeClientId;
    }
  } else if (role === 'client') {
    try {
      const rawClientUser = localStorage.getItem(TOKEN_KEYS.client.user);
      const parsedUser = rawClientUser ? JSON.parse(rawClientUser) : null;
      const cid = parsedUser?.clientId?._id || parsedUser?.clientId;
      if (cid) {
        config.headers['x-client-id'] = cid;
      }
    } catch {
      // backend resolveTenant derives clientId from JWT user
    }
  }

  return config;
});

const refreshPromises = {};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry && !originalRequest._skipRefresh) {
      originalRequest._retry = true;
      const role = originalRequest._panelRole || getActivePanelRole();
      const keys = TOKEN_KEYS[role];
      const refreshToken = keys ? localStorage.getItem(keys.refresh) : null;

      if (refreshToken) {
        try {
          if (!refreshPromises[role]) {
            refreshPromises[role] = axios
              .post(`${API_URL}/auth/refresh`, { refreshToken })
              .then((res) => {
                localStorage.setItem(keys.access, res.data.accessToken);
                localStorage.setItem(keys.refresh, res.data.refreshToken);
                return res.data.accessToken;
              })
              .finally(() => {
                delete refreshPromises[role];
              });
          }
          const newAccessToken = await refreshPromises[role];
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          return api(originalRequest);
        } catch (refreshErr) {
          const status = refreshErr?.response?.status;
          if (status === 401 || status === 403) {
            localStorage.removeItem(keys.access);
            localStorage.removeItem(keys.refresh);
            localStorage.removeItem(keys.user);
            window.location.href = `/${role}/login`;
          }
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
