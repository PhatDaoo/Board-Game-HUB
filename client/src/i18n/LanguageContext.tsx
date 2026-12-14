import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Locale, LocalizedText, LogEntry, MapThemeId } from '@shared/types';
import { formatLogEntry, TranslationKey, TRANSLATIONS } from './translations';

const STORAGE_KEY = 'monopoly_locale';

interface LanguageContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  t: (key: TranslationKey) => string;
  pick: (text: LocalizedText) => string;
  formatLog: (entry: LogEntry, mapTheme?: MapThemeId) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function loadInitialLocale(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'vi') return saved;
  } catch {
    // ignore storage errors
  }
  return 'vi';
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>(loadInitialLocale);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
    document.documentElement.lang = next;
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'vi' ? 'en' : 'vi');
  }, [locale, setLocale]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      locale,
      setLocale,
      toggleLocale,
      t: (key) => TRANSLATIONS[locale][key],
      pick: (text) => text[locale],
      formatLog: (entry, mapTheme = 'classic') => formatLogEntry(entry, locale, mapTheme),
    }),
    [locale, setLocale, toggleLocale],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useI18n(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useI18n must be used inside LanguageProvider');
  return ctx;
}
