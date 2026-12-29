export type ThemeId =
  | 'classic-ivory'
  | 'obsidian-gold'
  | 'olive-green'
  | 'midnight-blue'
  | 'minimal-white'
  | 'warm-paper-brown'
  | 'night-gray';

export type QuoteFontId =
  | 'amiri'
  | 'naskh'
  | 'tajawal'
  | 'plex'
  | 'scheherazade'
  | 'markazi'
  | 'cairo';

export interface ThemePalettePreview {
  canvas: string;
  rail: string;
  surface: string;
  ink: string;
  inkMuted: string;
  accent: string;
  border: string;
  ctaBg: string;
  ctaFg: string;
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  subtitle: string;
  polarity: 'light' | 'dark';
  isDefault?: boolean;
  metaColor: string;
  chevronColor: string;
  preview: ThemePalettePreview;
}

export interface FontOption {
  id: QuoteFontId;
  label: string;
  styleTag: string;
  cssFamily: string;
  sample: string;
}

export interface AppearancePreferences {
  themeId: ThemeId;
  syncWithSystem: boolean;
  preferredLightTheme: ThemeId;
  preferredDarkTheme: ThemeId;
  fontFamily: QuoteFontId;
  fontScale: number; // 0.9 to 1.3
  lineHeight: number; // 1.5 to 2.25
  reducedMotion: boolean;
}

export const APPEARANCE_STORAGE_KEY = 'risala_appearance_v1';
export const LEGACY_THEME_STORAGE_KEY = 'risala_theme_v1';

export const THEME_DEFINITIONS: ThemeDefinition[] = [
  {
    id: 'classic-ivory',
    name: 'العاجي الكلاسيكي',
    subtitle: 'عاجي دافئ بنحاسي عتيق',
    polarity: 'light',
    isDefault: true,
    metaColor: '#F7F5EF',
    chevronColor: '#7D633A',
    preview: {
      canvas: '#F7F5EF',
      rail: '#F0EDE5',
      surface: '#FCFBF8',
      ink: '#211E1A',
      inkMuted: '#6D665C',
      accent: '#A58A5D',
      border: '#E4DED2',
      ctaBg: '#211E1A',
      ctaFg: '#FCFBF8',
    },
  },
  {
    id: 'obsidian-gold',
    name: 'الأسود والذهبي',
    subtitle: 'مخملي داكن ببريق ذهبي هادئ',
    polarity: 'dark',
    metaColor: '#0F0E0D',
    chevronColor: '#C8AA73',
    preview: {
      canvas: '#0F0E0D',
      rail: '#151311',
      surface: '#1D1B17',
      ink: '#F4EFE6',
      inkMuted: '#A39A89',
      accent: '#C8AA73',
      border: '#2C2822',
      ctaBg: '#C8AA73',
      ctaFg: '#15120E',
    },
  },
  {
    id: 'olive-green',
    name: 'الأخضر الزيتوني',
    subtitle: 'كتان نباتي بظلال زيتونية راقية',
    polarity: 'light',
    metaColor: '#F3F5EF',
    chevronColor: '#3F5432',
    preview: {
      canvas: '#F3F5EF',
      rail: '#E8ECE1',
      surface: '#FAFBF7',
      ink: '#1E241C',
      inkMuted: '#5C6756',
      accent: '#556B45',
      border: '#D5DCCB',
      ctaBg: '#2F4026',
      ctaFg: '#FAFBF7',
    },
  },
  {
    id: 'midnight-blue',
    name: 'الأزرق الليلي',
    subtitle: 'كحلي سكوني بلمسات قمرية باردة',
    polarity: 'dark',
    metaColor: '#0E1420',
    chevronColor: '#A1C0E6',
    preview: {
      canvas: '#0E1420',
      rail: '#121A28',
      surface: '#192436',
      ink: '#EDF1F7',
      inkMuted: '#93A3BC',
      accent: '#7CA0CC',
      border: '#253247',
      ctaBg: '#7CA0CC',
      ctaFg: '#0C121C',
    },
  },
  {
    id: 'minimal-white',
    name: 'الأبيض البسيط',
    subtitle: 'معرض ناصع بخطوط رمادية نقية',
    polarity: 'light',
    metaColor: '#FAFAFB',
    chevronColor: '#2F343D',
    preview: {
      canvas: '#FAFAFB',
      rail: '#F2F3F5',
      surface: '#FFFFFF',
      ink: '#141619',
      inkMuted: '#5C626B',
      accent: '#4F5661',
      border: '#E4E6EB',
      ctaBg: '#141619',
      ctaFg: '#FFFFFF',
    },
  },
  {
    id: 'warm-paper-brown',
    name: 'البني الورقي',
    subtitle: 'مخطوط دافئ بحبر الجوز والنحاس',
    polarity: 'light',
    metaColor: '#EFE7DA',
    chevronColor: '#6F4929',
    preview: {
      canvas: '#EFE7DA',
      rail: '#E5D9C7',
      surface: '#F8F2E8',
      ink: '#2D2118',
      inkMuted: '#6F5846',
      accent: '#8F633C',
      border: '#D4C4AD',
      ctaBg: '#442E1F',
      ctaFg: '#FBF6EE',
    },
  },
  {
    id: 'night-gray',
    name: 'الرمادي الليلي',
    subtitle: 'غرافيت هادئ مريح للقراءة المطوّلة',
    polarity: 'dark',
    metaColor: '#1A1C1F',
    chevronColor: '#C7CFD8',
    preview: {
      canvas: '#1A1C1F',
      rail: '#202327',
      surface: '#282B31',
      ink: '#ECEEF0',
      inkMuted: '#9EA5AE',
      accent: '#A8B1BC',
      border: '#353941',
      ctaBg: '#DCE1E7',
      ctaFg: '#181A1D',
    },
  },
];

export const FONT_OPTIONS: FontOption[] = [
  {
    id: 'amiri',
    label: 'أميري',
    styleTag: 'كلاسيكي فاخر',
    cssFamily: "'Amiri', 'Noto Naskh Arabic', Georgia, serif",
    sample: 'الكلمة الطيبة أثرها باقٍ',
  },
  {
    id: 'naskh',
    label: 'نسخ عربي',
    styleTag: 'واضح ومتوازن',
    cssFamily: "'Noto Naskh Arabic', 'Amiri', Georgia, serif",
    sample: 'الكلمة الطيبة أثرها باقٍ',
  },
  {
    id: 'scheherazade',
    label: 'شهرزاد',
    styleTag: 'تراثي هادئ',
    cssFamily: "'Scheherazade New', 'Amiri', Georgia, serif",
    sample: 'الكلمة الطيبة أثرها باقٍ',
  },
  {
    id: 'markazi',
    label: 'مركزي',
    styleTag: 'أدبي رصين',
    cssFamily: "'Markazi Text', 'Amiri', Georgia, serif",
    sample: 'الكلمة الطيبة أثرها باقٍ',
  },
  {
    id: 'tajawal',
    label: 'تجوال',
    styleTag: 'عصري وبسيط',
    cssFamily: "'Tajawal', 'IBM Plex Sans Arabic', system-ui, sans-serif",
    sample: 'الكلمة الطيبة أثرها باقٍ',
  },
  {
    id: 'plex',
    label: 'بلكس عربي',
    styleTag: 'هندسي أنيق',
    cssFamily: "'IBM Plex Sans Arabic', 'Tajawal', system-ui, sans-serif",
    sample: 'الكلمة الطيبة أثرها باقٍ',
  },
  {
    id: 'cairo',
    label: 'كايرو',
    styleTag: 'واضح وحديث',
    cssFamily: "'Cairo', 'IBM Plex Sans Arabic', system-ui, sans-serif",
    sample: 'الكلمة الطيبة أثرها باقٍ',
  },
];

export const FONT_SCALE_PRESETS = [
  { value: 0.9, label: 'صغير' },
  { value: 1, label: 'عادي' },
  { value: 1.1, label: 'مريح' },
  { value: 1.2, label: 'كبير' },
  { value: 1.3, label: 'أكبر' },
] as const;

export const LINE_HEIGHT_PRESETS = [
  { value: 1.55, label: 'متقارب' },
  { value: 1.75, label: 'متوازن' },
  { value: 1.9, label: 'مريح' },
  { value: 2.1, label: 'واسع' },
  { value: 2.25, label: 'رحب' },
] as const;

export const DEFAULT_APPEARANCE: AppearancePreferences = {
  themeId: 'classic-ivory',
  syncWithSystem: false,
  preferredLightTheme: 'classic-ivory',
  preferredDarkTheme: 'obsidian-gold',
  fontFamily: 'amiri',
  fontScale: 1,
  lineHeight: 1.9,
  reducedMotion: false,
};

const VALID_THEME_IDS = new Set<ThemeId>(THEME_DEFINITIONS.map((t) => t.id));
const VALID_FONT_IDS = new Set<QuoteFontId>(FONT_OPTIONS.map((f) => f.id));

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && VALID_THEME_IDS.has(value as ThemeId);
}

export function isFontId(value: unknown): value is QuoteFontId {
  return typeof value === 'string' && VALID_FONT_IDS.has(value as QuoteFontId);
}

export function getThemeDefinition(id: ThemeId): ThemeDefinition {
  return THEME_DEFINITIONS.find((t) => t.id === id) || THEME_DEFINITIONS[0];
}

export function getFontOption(id: QuoteFontId): FontOption {
  return FONT_OPTIONS.find((f) => f.id === id) || FONT_OPTIONS[0];
}

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num * 100) / 100));
}

export function getLightThemes(): ThemeDefinition[] {
  return THEME_DEFINITIONS.filter((t) => t.polarity === 'light');
}

export function getDarkThemes(): ThemeDefinition[] {
  return THEME_DEFINITIONS.filter((t) => t.polarity === 'dark');
}

/**
 * Safely parse persisted appearance preferences, migrating legacy 'light'/'dark'
 * values from risala_theme_v1 seamlessly.
 */
export function parseAppearancePreferences(
  rawJson: string | null | undefined,
  legacyTheme?: string | null
): AppearancePreferences {
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson) as Partial<AppearancePreferences>;
      if (parsed && typeof parsed === 'object') {
        const themeId = isThemeId(parsed.themeId) ? parsed.themeId : DEFAULT_APPEARANCE.themeId;
        const preferredLightTheme =
          isThemeId(parsed.preferredLightTheme) &&
          getThemeDefinition(parsed.preferredLightTheme).polarity === 'light'
            ? parsed.preferredLightTheme
            : DEFAULT_APPEARANCE.preferredLightTheme;
        const preferredDarkTheme =
          isThemeId(parsed.preferredDarkTheme) &&
          getThemeDefinition(parsed.preferredDarkTheme).polarity === 'dark'
            ? parsed.preferredDarkTheme
            : DEFAULT_APPEARANCE.preferredDarkTheme;

        return {
          themeId,
          syncWithSystem: Boolean(parsed.syncWithSystem),
          preferredLightTheme,
          preferredDarkTheme,
          fontFamily: isFontId(parsed.fontFamily)
            ? parsed.fontFamily
            : DEFAULT_APPEARANCE.fontFamily,
          fontScale: clampNumber(parsed.fontScale, 0.9, 1.3, DEFAULT_APPEARANCE.fontScale),
          lineHeight: clampNumber(parsed.lineHeight, 1.55, 2.25, DEFAULT_APPEARANCE.lineHeight),
          reducedMotion: Boolean(parsed.reducedMotion),
        };
      }
    } catch {
      // Fall through to legacy migration
    }
  }

  if (legacyTheme === 'dark') {
    return { ...DEFAULT_APPEARANCE, themeId: 'obsidian-gold' };
  }
  if (isThemeId(legacyTheme)) {
    return { ...DEFAULT_APPEARANCE, themeId: legacyTheme };
  }
  return { ...DEFAULT_APPEARANCE };
}

/** Resolve the theme ID that should actually paint given OS color scheme */
export function resolveActiveThemeId(
  prefs: Pick<
    AppearancePreferences,
    'themeId' | 'syncWithSystem' | 'preferredLightTheme' | 'preferredDarkTheme'
  >,
  systemPrefersDark: boolean
): ThemeId {
  if (prefs.syncWithSystem) {
    return systemPrefersDark ? prefs.preferredDarkTheme : prefs.preferredLightTheme;
  }
  return prefs.themeId;
}

export function arePreferencesEqual(
  a: AppearancePreferences,
  b: AppearancePreferences
): boolean {
  return (
    a.themeId === b.themeId &&
    a.syncWithSystem === b.syncWithSystem &&
    a.preferredLightTheme === b.preferredLightTheme &&
    a.preferredDarkTheme === b.preferredDarkTheme &&
    a.fontFamily === b.fontFamily &&
    Math.abs(a.fontScale - b.fontScale) < 0.001 &&
    Math.abs(a.lineHeight - b.lineHeight) < 0.001 &&
    a.reducedMotion === b.reducedMotion
  );
}

/** Relative luminance helper (WCAG 2.1) for contrast verification tests */
export function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const brighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (brighter + 0.05) / (darker + 0.05);
}
