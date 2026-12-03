import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { DEFAULT_API_BASE_URL } from '../services/api';
import { DEMO_LEAK_EVENTS, DEMO_PLANTS, DEMO_RECENT_ACTIVITY } from '../data/demoData';

const AppContext = createContext(null);
const SESSION_KEY = 'zephra_operator_session';
const ACCOUNTS_KEY = 'zephra_demo_accounts';

function readStoredSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function readStoredAccounts() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(readStoredSession);
  const [apiBaseUrl, setApiBaseUrl] = useState(DEFAULT_API_BASE_URL);
  const [demoMode, setDemoMode] = useState(!DEFAULT_API_BASE_URL);
  const [selectedPlantId, setSelectedPlantId] = useState(DEMO_PLANTS[0].id);
  const [pressureUnit, setPressureUnit] = useState('kPa');
  const [tariffInrPerKwh, setTariffInrPerKwh] = useState(8);

  const [notifications, setNotifications] = useState(() =>
    DEMO_RECENT_ACTIVITY.slice(0, 4).map((item, idx) => ({
      ...item,
      read: idx > 1,
    }))
  );

  const [maintenanceLogs, setMaintenanceLogs] = useState(DEMO_LEAK_EVENTS);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback(({ title, description = '', variant = 'info' }) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, title, description, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const persistSession = useCallback((sessionUser) => {
    setUser(sessionUser);
    try {
      if (sessionUser) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const login = useCallback(
    ({ email, password }) => {
      const normalized = email.trim().toLowerCase();
      const accounts = readStoredAccounts();
      const found = accounts.find((a) => a.email === normalized && a.password === password);
      if (!found) {
        throw new Error('Invalid email or password. Register a new account or use Demo Operator access.');
      }
      const sessionUser = {
        name: found.name,
        email: found.email,
        role: found.role || 'Plant Operator',
        plantSite: found.plantSite || 'Demo Plant (Bay B)',
        isDemoUser: true,
      };
      persistSession(sessionUser);
      return sessionUser;
    },
    [persistSession]
  );

  const register = useCallback(
    ({ name, email, password, role, plantSite }) => {
      const normalized = email.trim().toLowerCase();
      const accounts = readStoredAccounts();
      if (accounts.some((a) => a.email === normalized)) {
        throw new Error('An operator account with this email already exists.');
      }
      const newAccount = {
        name: name.trim(),
        email: normalized,
        password,
        role: role || 'Plant Operator',
        plantSite: plantSite || 'Demo Plant (Bay B)',
      };
      try {
        localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts, newAccount]));
      } catch {
        // ignore storage errors
      }
      const sessionUser = {
        name: newAccount.name,
        email: newAccount.email,
        role: newAccount.role,
        plantSite: newAccount.plantSite,
        isDemoUser: true,
      };
      persistSession(sessionUser);
      return sessionUser;
    },
    [persistSession]
  );

  const loginAsDemo = useCallback(() => {
    const demoUser = {
      name: 'Demo Operator',
      email: 'operator@zephra.demo',
      role: 'Maintenance & Energy Team',
      plantSite: 'Demo Plant (Bay B)',
      isDemoUser: true,
    };
    persistSession(demoUser);
    return demoUser;
  }, [persistSession]);

  const logout = useCallback(() => {
    persistSession(null);
  }, [persistSession]);

  const selectedPlant = useMemo(
    () => DEMO_PLANTS.find((p) => p.id === selectedPlantId) || DEMO_PLANTS[0],
    [selectedPlantId]
  );

  const connectionStatus = useMemo(() => {
    if (demoMode) return 'Demo Mode';
    if (!apiBaseUrl) return 'Offline';
    return 'Online';
  }, [demoMode, apiBaseUrl]);

  const value = useMemo(
    () => ({
      user,
      login,
      register,
      loginAsDemo,
      logout,
      apiBaseUrl,
      setApiBaseUrl,
      demoMode,
      setDemoMode,
      selectedPlantId,
      setSelectedPlantId,
      selectedPlant,
      plants: DEMO_PLANTS,
      pressureUnit,
      setPressureUnit,
      tariffInrPerKwh,
      setTariffInrPerKwh,
      connectionStatus,
      notifications,
      markAllNotificationsRead,
      maintenanceLogs,
      setMaintenanceLogs,
      toasts,
      addToast,
      dismissToast,
    }),
    [
      user,
      login,
      register,
      loginAsDemo,
      logout,
      apiBaseUrl,
      demoMode,
      selectedPlantId,
      selectedPlant,
      pressureUnit,
      tariffInrPerKwh,
      connectionStatus,
      notifications,
      markAllNotificationsRead,
      maintenanceLogs,
      toasts,
      addToast,
      dismissToast,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider');
  }
  return ctx;
}
