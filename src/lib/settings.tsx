import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getSettings } from './api/core';
import { DEFAULT_SETTINGS } from './defaults';
import { isEn } from './i18n';
import type { LegalTexts, SiteSettings } from './types';

interface SettingsState {
  /** Settings in the interface language (English texts fall back to Arabic when left empty). */
  settings: SiteSettings;
  /** The stored settings, both languages — for the admin editor. */
  raw: SiteSettings;
  reload: () => Promise<void>;
}

/** Picks the English version of every editable text when the interface is in English. */
export function localizeSettings(s: SiteSettings): SiteSettings {
  if (!isEn()) return s;
  const en = s.en;
  const legal = Object.fromEntries(
    (Object.keys(s.legal) as Array<keyof LegalTexts>).map((k) => [k, en.legal?.[k]?.trim() ? en.legal[k] : s.legal[k]]),
  ) as unknown as LegalTexts;
  return {
    ...s,
    companyName: en.companyName?.trim() || s.companyName,
    address: en.address?.trim() || s.address,
    bankTransferInfo: en.bankTransferInfo?.trim() || s.bankTransferInfo,
    privacyPolicy: en.privacyPolicy?.trim() || s.privacyPolicy,
    terms: en.terms?.trim() || s.terms,
    legal,
    faq: en.faq?.length ? en.faq : s.faq,
  };
}

const SettingsContext = createContext<SettingsState>({
  settings: localizeSettings(DEFAULT_SETTINGS),
  raw: DEFAULT_SETTINGS,
  reload: async () => {},
});

/** Loads the admin-editable site settings (contact info, legal texts, limits) once for the whole app. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [raw, setRaw] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const reload = useCallback(async () => {
    setRaw(await getSettings());
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);
  const value = useMemo(() => ({ settings: localizeSettings(raw), raw, reload }), [raw, reload]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  return useContext(SettingsContext);
}
