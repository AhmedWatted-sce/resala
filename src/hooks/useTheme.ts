import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  APPEARANCE_STORAGE_KEY,
  AppearancePreferences,
  DEFAULT_APPEARANCE,
  getFontOption,
  getThemeDefinition,
  LEGACY_THEME_STORAGE_KEY,
  parseAppearancePreferences,
  resolveActiveThemeId,
  ThemeId,
} from '../utils/themes';

export type AppTheme = ThemeId;

function readInitialPreferences(): AppearancePreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_APPEARANCE };
  try {
    const raw = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
    const legacy = window.localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
    return parseAppearancePreferences(raw, legacy);
  } catch {
    return { ...DEFAULT_APPEARANCE };
  }
}

function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function applyAppearanceToDocument(
  prefs: AppearancePreferences,
  systemPrefersDark: boolean
): ThemeId {
  const activeId = resolveActiveThemeId(prefs, systemPrefersDark);
  if (typeof document === 'undefined') return activeId;

  const def = getThemeDefinition(activeId);
  const font = getFontOption(prefs.fontFamily);
  const root = document.documentElement;

  root.setAttribute('data-theme', activeId);
  root.classList.toggle('dark', def.polarity === 'dark');

  root.style.setProperty('--app-font-quote', font.cssFamily);
  root.style.setProperty('--app-font-display', font.cssFamily);
  root.style.setProperty('--app-font-scale', String(prefs.fontScale));
  root.style.setProperty('--app-line-height', String(prefs.lineHeight));

  if (prefs.reducedMotion) {
    root.setAttribute('data-reduced-motion', 'true');
  } else {
    root.removeAttribute('data-reduced-motion');
  }

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', def.metaColor);
  }

  const metaStatus = document.querySelector(
    'meta[name="apple-mobile-web-app-status-bar-style"]'
  );
  if (metaStatus) {
    metaStatus.setAttribute(
      'content',
      def.polarity === 'dark' ? 'black-translucent' : 'default'
    );
  }

  return activeId;
}

export function useTheme() {
  const [savedPrefs, setSavedPrefs] = useState<AppearancePreferences>(readInitialPreferences);
  const [previewPrefs, setPreviewPrefs] = useState<AppearancePreferences | null>(null);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(getSystemPrefersDark);

  // Listen to OS appearance changes live
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const effectivePrefs = previewPrefs ?? savedPrefs;
  const activeThemeId = useMemo(
    () => resolveActiveThemeId(effectivePrefs, systemPrefersDark),
    [effectivePrefs, systemPrefersDark]
  );
  const activeTheme = useMemo(() => getThemeDefinition(activeThemeId), [activeThemeId]);

  // Apply live preview (or saved prefs) straight to document root
  useEffect(() => {
    applyAppearanceToDocument(effectivePrefs, systemPrefersDark);
  }, [effectivePrefs, systemPrefersDark]);

  // Persist ONLY committed preferences across sessions
  useEffect(() => {
    try {
      window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(savedPrefs));
      const committedThemeId = resolveActiveThemeId(savedPrefs, systemPrefersDark);
      const polarity = getThemeDefinition(committedThemeId).polarity;
      window.localStorage.setItem(LEGACY_THEME_STORAGE_KEY, polarity);
    } catch {
      // Ignore storage quota errors
    }
  }, [savedPrefs, systemPrefersDark]);

  const setTheme = useCallback((next: ThemeId) => {
    const def = getThemeDefinition(next);
    setPreviewPrefs(null);
    setSavedPrefs((prev) => ({
      ...prev,
      themeId: next,
      syncWithSystem: false,
      preferredLightTheme: def.polarity === 'light' ? next : prev.preferredLightTheme,
      preferredDarkTheme: def.polarity === 'dark' ? next : prev.preferredDarkTheme,
    }));
  }, []);

  const toggleTheme = useCallback(() => {
    setPreviewPrefs(null);
    setSavedPrefs((prev) => {
      const currentActive = resolveActiveThemeId(prev, getSystemPrefersDark());
      const currentDef = getThemeDefinition(currentActive);
      const nextId =
        currentDef.polarity === 'dark'
          ? prev.preferredLightTheme
          : prev.preferredDarkTheme;
      return {
        ...prev,
        themeId: nextId,
        syncWithSystem: false,
      };
    });
  }, []);

  const startLivePreview = useCallback((draft: AppearancePreferences) => {
    setPreviewPrefs(draft);
  }, []);

  const commitPreferences = useCallback((next: AppearancePreferences) => {
    setPreviewPrefs(null);
    setSavedPrefs(next);
  }, []);

  const revertPreview = useCallback(() => {
    setPreviewPrefs(null);
  }, []);

  return {
    theme: activeThemeId,
    activeTheme,
    isDark: activeTheme.polarity === 'dark',
    preferences: savedPrefs,
    effectivePreferences: effectivePrefs,
    isPreviewing: previewPrefs !== null,
    systemPrefersDark,
    setTheme,
    toggleTheme,
    startLivePreview,
    commitPreferences,
    revertPreview,
  };
}
