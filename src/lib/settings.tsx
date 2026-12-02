import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getSettings } from './api/core';
import { DEFAULT_SETTINGS } from './defaults';
import type { SiteSettings } from './types';

interface SettingsState {
  settings: SiteSettings;
  reload: () => Promise<void>;
}

const SettingsContext = createContext<SettingsState>({ settings: DEFAULT_SETTINGS, reload: async () => {} });

/** Loads the admin-editable site settings (contact info, legal texts, limits) once for the whole app. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const reload = useCallback(async () => {
    setSettings(await getSettings());
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);
  const value = useMemo(() => ({ settings, reload }), [settings, reload]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  return useContext(SettingsContext);
}
