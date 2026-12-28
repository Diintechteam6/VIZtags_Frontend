import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { TOKEN_KEYS, getActivePanelRole } from '../services/api';

const AuthContext = createContext(null);

function readCachedSessions() {
  const roles = ['superadmin', 'admin', 'client'];
  const initial = { superadmin: null, admin: null, client: null };
  roles.forEach((role) => {
    const token = localStorage.getItem(TOKEN_KEYS[role].access);
    const rawUser = localStorage.getItem(TOKEN_KEYS[role].user);
    if (token && rawUser) {
      try {
        const parsed = JSON.parse(rawUser);
        if (parsed && parsed.role === role) {
          initial[role] = parsed;
        }
      } catch {
        // ignore corrupted cache
      }
    }
  });
  return initial;
}

export function AuthProvider({ children }) {
  // Hydrate synchronously from localStorage so pages render in 0ms without blocking on "Authenticating..."
  const [sessions, setSessions] = useState(readCachedSessions);
  const [loading] = useState(false);
  const [activeClientId, setActiveClientId] = useState(
    () => localStorage.getItem('viztags_admin_active_client_id') || ''
  );

  const clearRoleStorage = (role) => {
    localStorage.removeItem(TOKEN_KEYS[role].access);
    localStorage.removeItem(TOKEN_KEYS[role].refresh);
    localStorage.removeItem(TOKEN_KEYS[role].user);
  };

  // Background verification to keep user info fresh and invalidate revoked tokens
  const fetchAllSessions = useCallback(async () => {
    const roles = ['superadmin', 'admin', 'client'];

    await Promise.all(
      roles.map(async (role) => {
        const token = localStorage.getItem(TOKEN_KEYS[role].access);
        if (!token) return;
        try {
          const { data } = await api.get('/auth/me', {
            _panelRole: role,
          });
          if (data.user && data.user.role === role) {
            if (data.accessToken) {
              localStorage.setItem(TOKEN_KEYS[role].access, data.accessToken);
            }
            if (data.refreshToken) {
              localStorage.setItem(TOKEN_KEYS[role].refresh, data.refreshToken);
            }
            localStorage.setItem(TOKEN_KEYS[role].user, JSON.stringify(data.user));
            setSessions((prev) => ({ ...prev, [role]: data.user }));

            if (role === 'client' && data.user.clientId) {
              const cid = data.user.clientId._id || data.user.clientId;
              localStorage.setItem('viztags_client_id', cid);
            } else if (role === 'admin' && !localStorage.getItem('viztags_admin_active_client_id')) {
              const first = data.user.assignedClients?.[0]?._id;
              if (first) {
                localStorage.setItem('viztags_admin_active_client_id', first);
                setActiveClientId(first);
              }
            }
          } else {
            clearRoleStorage(role);
            setSessions((prev) => ({ ...prev, [role]: null }));
          }
        } catch (err) {
          if (err.response && (err.response.status === 401 || err.response.status === 403)) {
            clearRoleStorage(role);
            setSessions((prev) => ({ ...prev, [role]: null }));
          }
        }
      })
    );
  }, []);

  useEffect(() => {
    fetchAllSessions();
  }, [fetchAllSessions]);

  const login = async (email, password, expectedRole = null) => {
    const { data } = await api.post('/auth/login', { email, password });
    const loggedInUser = data.user;

    if (expectedRole && loggedInUser.role !== expectedRole) {
      throw new Error(`Access denied: This login page is strictly for ${expectedRole} accounts.`);
    }

    const keys = TOKEN_KEYS[loggedInUser.role];
    localStorage.setItem(keys.access, data.accessToken);
    localStorage.setItem(keys.refresh, data.refreshToken);
    localStorage.setItem(keys.user, JSON.stringify(loggedInUser));

    if (loggedInUser.role === 'client' && loggedInUser.clientId) {
      const cid = loggedInUser.clientId._id || loggedInUser.clientId;
      localStorage.setItem('viztags_client_id', cid);
    } else if (loggedInUser.role === 'admin' && loggedInUser.assignedClients?.length > 0) {
      const cid = loggedInUser.assignedClients[0]._id || loggedInUser.assignedClients[0];
      localStorage.setItem('viztags_admin_active_client_id', cid);
      setActiveClientId(cid);
    }

    setSessions((prev) => ({ ...prev, [loggedInUser.role]: loggedInUser }));
    return loggedInUser;
  };

  const logout = async (roleToLogout = null) => {
    const role = roleToLogout || getActivePanelRole();
    const keys = TOKEN_KEYS[role];
    const token = keys ? localStorage.getItem(keys.access) : null;

    if (token) {
      try {
        await api.post('/auth/logout', {}, { _panelRole: role, headers: { Authorization: `Bearer ${token}` } });
      } catch {
        // ignore
      }
    }

    if (keys) clearRoleStorage(role);
    if (role === 'client') localStorage.removeItem('viztags_client_id');
    if (role === 'admin') {
      localStorage.removeItem('viztags_admin_active_client_id');
      setActiveClientId('');
    }

    setSessions((prev) => ({ ...prev, [role]: null }));
  };

  const selectClientContext = (clientId) => {
    if (clientId) {
      localStorage.setItem('viztags_admin_active_client_id', clientId);
      setActiveClientId(clientId);
    } else {
      localStorage.removeItem('viztags_admin_active_client_id');
      setActiveClientId('');
    }
  };

  const currentRole = getActivePanelRole();
  const user = sessions[currentRole] || null;

  return (
    <AuthContext.Provider
      value={{
        user,
        sessions,
        loading,
        login,
        logout,
        activeClientId,
        selectClientContext,
        refreshSessions: fetchAllSessions,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

const FALLBACK_AUTH = {
  user: null,
  sessions: { superadmin: null, admin: null, client: null },
  loading: false,
  login: async () => {},
  logout: async () => {},
  activeClientId: '',
  selectClientContext: () => {},
  refreshSessions: async () => {},
};

export const useAuth = () => useContext(AuthContext) || FALLBACK_AUTH;
