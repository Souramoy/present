import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { apiRequest } from '../services/api.js';
import { DEFAULT_REVEAL_AT_ISO } from '../config/event.js';
import { computeVillageProgress } from '../../lib/rules.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState({ sentCount: 0, receivedCount: 0 });
  const [eventStatus, setEventStatus] = useState({
    eventName: 'Christmas Express',
    revealAt: DEFAULT_REVEAL_AT_ISO,
    revealed: false,
    registrationEnabled: true,
    eventEnabled: true,
    blobConfigured: false,
    storageMode: 'neon',
    counts: { registeredCount: 0, totalWishes: 0, totalSeats: 10 },
    village: computeVillageProgress(0),
  });
  const serverOffsetRef = useRef(0);

  const syncClockOffset = useCallback((serverNowIso) => {
    if (!serverNowIso) return;
    const serverMs = Date.parse(serverNowIso);
    if (!Number.isNaN(serverMs)) {
      serverOffsetRef.current = serverMs - Date.now();
    }
  }, []);

  const getServerNowMs = useCallback(() => Date.now() + serverOffsetRef.current, []);

  const refreshEventStatus = useCallback(async () => {
    try {
      const data = await apiRequest('/api/event/status');
      syncClockOffset(data.serverNow);
      setEventStatus(data);
      return data;
    } catch {
      return null;
    }
  }, [syncClockOffset]);

  const refreshSession = useCallback(async () => {
    try {
      const data = await apiRequest('/api/auth/session');
      syncClockOffset(data.serverNow);
      setUser(data.authenticated ? data.user : null);
      setCounts(data.counts || { sentCount: 0, receivedCount: 0 });
      setEventStatus((prev) => ({
        ...prev,
        revealAt: data.revealAt || prev.revealAt,
        revealed: Boolean(data.revealed),
        blobConfigured: Boolean(data.blobConfigured),
        storageMode: data.storageMode || prev.storageMode,
        village: data.village || prev.village,
      }));
      return data.authenticated ? data.user : null;
    } catch {
      setUser(null);
      setCounts({ sentCount: 0, receivedCount: 0 });
      return null;
    }
  }, [syncClockOffset]);

  const pollSummary = useCallback(async () => {
    if (!user) return null;
    try {
      const data = await apiRequest('/api/messages/summary');
      syncClockOffset(data.serverNow);
      setCounts({ sentCount: data.sentCount, receivedCount: data.receivedCount });
      setEventStatus((prev) => ({
        ...prev,
        revealAt: data.revealAt || prev.revealAt,
        revealed: Boolean(data.revealed),
        village: data.village || prev.village,
        counts: {
          ...prev.counts,
          totalWishes: data.totalWishes ?? prev.counts.totalWishes,
          registeredCount: data.registeredCount ?? prev.counts.registeredCount,
        },
      }));
      return data;
    } catch {
      return null;
    }
  }, [user, syncClockOffset]);

  useEffect(() => {
    let active = true;
    (async () => {
      await Promise.all([refreshEventStatus(), refreshSession()]);
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [refreshEventStatus, refreshSession]);

  // 10-second polling for live mailbox & village updates (as requested in prompt)
  useEffect(() => {
    if (!user) return undefined;
    const id = window.setInterval(() => {
      pollSummary();
    }, 10000);
    return () => window.clearInterval(id);
  }, [user, pollSummary]);

  const login = async (credentials) => {
    const data = await apiRequest('/api/auth/login', { method: 'POST', body: credentials });
    setUser(data.user);
    await Promise.all([refreshSession(), refreshEventStatus()]);
    return data.user;
  };

  const register = async (payload) => {
    const data = await apiRequest('/api/auth/register', { method: 'POST', body: payload });
    setUser(data.user);
    await Promise.all([refreshSession(), refreshEventStatus()]);
    return data.user;
  };

  const logout = async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
    setCounts({ sentCount: 0, receivedCount: 0 });
    await refreshEventStatus();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        counts,
        eventStatus,
        getServerNowMs,
        login,
        register,
        logout,
        refreshSession,
        refreshEventStatus,
        pollSummary,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
