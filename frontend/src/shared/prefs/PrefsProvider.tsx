import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { STORAGE_KEYS } from '@/shared/config';
import { dictionaries, LANGS, type Dict, type L10n, type Lang } from '@/shared/i18n';
import { readChoice, write } from './storage';

export type Theme = 'light' | 'dark';
const THEMES: Theme[] = ['light', 'dark'];

type Prefs = {
  lang: Lang;
  setLang: (l: Lang) => void;
  theme: Theme;
  toggleTheme: () => void;
  /** Орчуулгын толь (t.nav.order гэх мэт) */
  t: Dict;
  /** Өгөгдлийн орчуулгатай текстийг сонгох: l(product.name) */
  l: (x: L10n) => string;
};

const PrefsContext = createContext<Prefs | null>(null);

/** Хэл ба өнгөний горимыг хадгалж, <html lang/data-theme>-д тусгана. */
export function PrefsProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => readChoice(STORAGE_KEYS.lang, LANGS, 'mn'));
  const [theme, setTheme] = useState<Theme>(() =>
    readChoice(STORAGE_KEYS.theme, THEMES, matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
  );

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    write(STORAGE_KEYS.theme, theme);
  }, [theme]);

  useLayoutEffect(() => {
    document.documentElement.lang = lang;
    write(STORAGE_KEYS.lang, lang);
  }, [lang]);

  const toggleTheme = useCallback(() => setTheme((v) => (v === 'dark' ? 'light' : 'dark')), []);

  const value = useMemo<Prefs>(
    () => ({ lang, setLang, theme, toggleTheme, t: dictionaries[lang], l: (x) => x[lang] }),
    [lang, theme, toggleTheme],
  );
  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export function usePrefs(): Prefs {
  const v = useContext(PrefsContext);
  if (!v) throw new Error('usePrefs: PrefsProvider дотор ашиглана уу');
  return v;
}
