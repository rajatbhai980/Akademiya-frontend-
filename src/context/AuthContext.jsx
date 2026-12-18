import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { authApi } from '../api';
import { fetchCsrfToken } from '../api/csrf';
import axiosClient from '../api/axiosClient';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [authCheckError, setAuthCheckError] = useState(false);
  const authRequestId = useRef(0);

  const refreshUser = useCallback(async () => {
    const requestId = ++authRequestId.current;
    setIsLoading(true);
    setAuthCheckError(false);

    try {
      const { data } = await authApi.fetchCurrentUser();
      if (requestId !== authRequestId.current) return;
      setIsAuthenticated(Boolean(data.authenticated));
      setUser(data.user ?? null);
    } catch (error) {
      if (requestId !== authRequestId.current) return;

      if (error.status === 401) {
        setIsAuthenticated(false);
        setUser(null);
      } else {
        // A network/server error cannot tell us whether the session is valid.
        // Preserve any known login and let the UI offer a retry if state is unknown.
        setAuthCheckError(true);
      }
    } finally {
      if (requestId === authRequestId.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // Start the read-only session check while CSRF initializes. `/me` does not need CSRF.
    fetchCsrfToken(axiosClient).catch(() => {});
    refreshUser();
  }, [refreshUser]);

  const login = useCallback((userData) => {
    authRequestId.current += 1;
    setUser(userData ?? null);
    setIsAuthenticated(Boolean(userData));
    setAuthCheckError(false);
    setIsLoading(false);
  }, []);

  const logout = useCallback(async () => {
    authRequestId.current += 1;
    try {
      await authApi.logout();
    } catch {
      // Keep the UI in sync even if the server rejects the logout request.
    } finally {
      setUser(null);
      setIsAuthenticated(false);
      setAuthCheckError(false);
      setIsLoading(false);
    }
  }, []);

  const value = useMemo(
    () => ({ user, isAuthenticated, isLoading, authCheckError, login, logout, refreshUser }),
    [user, isAuthenticated, isLoading, authCheckError, login, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
