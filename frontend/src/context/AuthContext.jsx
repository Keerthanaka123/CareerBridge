import React, { createContext, useCallback, useEffect, useState } from 'react';
import api from '../services/api';
import { useToast } from './ToastContext';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const toast = useToast();
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('cb_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('cb_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('cb_token')));

  const logout = useCallback((silent = false) => {
    localStorage.removeItem('cb_token');
    localStorage.removeItem('cb_user');
    setToken(null);
    setUser(null);
    if (!silent) {
      toast?.info('You have been logged out.');
    }
  }, [toast]);

  const fetchCurrentUser = useCallback(async () => {
    const storedToken = localStorage.getItem('cb_token');
    if (!storedToken) {
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
      localStorage.setItem('cb_user', JSON.stringify(res.data.user));
    } catch {
      logout(true);
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  useEffect(() => {
    const handleExpired = () => {
      setToken(null);
      setUser(null);
      toast?.error('Session expired. Please log in again.');
    };
    window.addEventListener('cb-session-expired', handleExpired);
    return () => window.removeEventListener('cb-session-expired', handleExpired);
  }, [toast]);

  const loginSuccess = (newToken, userData) => {
    localStorage.setItem('cb_token', newToken);
    localStorage.setItem('cb_user', JSON.stringify(userData));
    setToken(newToken);
    setUser(userData);
  };

  const updateUser = (updated) => {
    setUser(updated);
    localStorage.setItem('cb_user', JSON.stringify(updated));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        loginSuccess,
        logout,
        updateUser,
        refreshUser: fetchCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
