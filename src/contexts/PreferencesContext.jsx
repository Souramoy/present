import { createContext, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'ce_preferences_v1';
const PreferencesContext = createContext(null);

export function PreferencesProvider({ children }) {
  const [prefs, setPrefs] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return {
        soundEnabled: typeof saved.soundEnabled === 'boolean' ? saved.soundEnabled : false,
        volume: typeof saved.volume === 'number' ? Math.min(1, Math.max(0, saved.volume)) : 0.5,
        reduceMotion: typeof saved.reduceMotion === 'boolean' ? saved.reduceMotion : false,
      };
    } catch {
      return { soundEnabled: false, volume: 0.5, reduceMotion: false };
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage errors
    }
    if (prefs.reduceMotion) {
      document.documentElement.classList.add('reduce-motion');
    } else {
      document.documentElement.classList.remove('reduce-motion');
    }
  }, [prefs]);

  const updatePrefs = (patch) => setPrefs((prev) => ({ ...prev, ...patch }));

  return (
    <PreferencesContext.Provider value={{ ...prefs, updatePrefs }}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used within PreferencesProvider');
  return ctx;
}
