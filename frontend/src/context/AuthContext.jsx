import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('cb_user') || sessionStorage.getItem('cb_user');
    try {
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem('cb_token') || sessionStorage.getItem('cb_token');
    if (!token) {
      setUser(null);
      setProfile(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setProfile(data.profile);
      const storage = localStorage.getItem('cb_token') ? localStorage : sessionStorage;
      storage.setItem('cb_user', JSON.stringify(data.user));
    } catch {
      localStorage.removeItem('cb_token');
      localStorage.removeItem('cb_user');
      sessionStorage.removeItem('cb_token');
      sessionStorage.removeItem('cb_user');
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async ({ email, password, rememberMe }) => {
    const { data } = await api.post('/auth/login', { email, password, rememberMe });
    const storage = rememberMe ? localStorage : sessionStorage;
    const otherStorage = rememberMe ? sessionStorage : localStorage;
    otherStorage.removeItem('cb_token');
    otherStorage.removeItem('cb_user');

    storage.setItem('cb_token', data.token);
    storage.setItem('cb_user', JSON.stringify(data.user));
    setUser(data.user);
    await refreshMe();
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('cb_token');
    localStorage.removeItem('cb_user');
    sessionStorage.removeItem('cb_token');
    sessionStorage.removeItem('cb_user');
    setUser(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, logout, refreshMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
