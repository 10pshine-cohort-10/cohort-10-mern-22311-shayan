import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import useWindowEvent from '../hooks/useWindowEvent';
import { authApi, clearToken, getToken, saveToken, TOKEN_KEY } from '../utils/api';
import { connectLive, disconnectLive } from '../utils/live';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(getToken() ? 'loading' : 'ready');
  const [attempt, setAttempt] = useState(0);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);
  useWindowEvent('session-expired', logout);

  // After a page refresh the token is still saved, so ask the server who it belongs to
  useEffect(() => {
    if (!getToken()) return;

    const loadUser = async () => {
      try {
        const data = await authApi.me();
        setUser(data.user);
        setStatus('ready');
      } catch (err) {
        // 401 and 404 mean the login is no longer valid. Anything else is a server problem.
        const isInvalid = err.status === 401 || err.status === 404;
        if (isInvalid) logout();
        setStatus(isInvalid ? 'ready' : 'error');
      }
    };
    loadUser();
  }, [attempt, logout]);

  // Live updates run as long as someone is logged in
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return undefined;
    connectLive(getToken());
    return disconnectLive;
  }, [userId]);

  const loadAgain = useCallback(() => {
    setUser(null);
    setStatus(getToken() ? 'loading' : 'ready');
    setAttempt((count) => count + 1);
  }, []);

  // The browser sends this event when another tab logs in or out
  const handleStorage = useCallback(
    (event) => {
      if (event.key === TOKEN_KEY) loadAgain();
    },
    [loadAgain]
  );
  useWindowEvent('storage', handleStorage);

  const signIn = useCallback((data) => {
    saveToken(data.token);
    setUser(data.user);
  }, []);

  const value = useMemo(
    () => ({ user, status, signIn, logout, setUser, loadAgain }),
    [user, status, signIn, logout, loadAgain]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
