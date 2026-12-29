import { CanvasRatio, StudioLayer, StudioTemplate, TemplateCategory } from '../types';
import { normalizeArabic } from './quoteEngine';
import { computeAutoFontSize, hasArabicDiacritics } from './studioAdvanced';
import { getLogicalArtboardSize } from './studioEngine';

export interface TemplateCategoryMeta {
  id: TemplateCategory;
  label: string;
}

export const TEMPLATE_CATEGORIES: TemplateCategoryMeta[] = [
  { id: 'minimalist', label: 'بسيط' },
  { id: 'luxury-black-gold', label: 'أسود وذهبي فاخر' },
  { id: 'ivory-classic', label: 'عاجي كلاسيكي' },
  { id: 'modern-arabic', label: 'عربي عصري' },
  { id: 'islamic-geometric', label: 'هندسة إسلامية' },
  { id: 'traditional-arabic', label: 'تراثي عربي' },
  { id: 'elegant-typography', label: 'تايبوغرافي أنيق' },
  { id: 'nature-inspired', label: 'مستوحى من الطبيعة' },
  { id: 'dark-photography', label: 'تصوير داكن' },
  { id: 'paper-texture', label: 'ملمس الورق' },
  { id: 'vintage', label: 'عتيق' },
  { id: 'floral', label: 'زهور ناعمة' },
  { id: 'olive-green', label: 'أخضر زيتوني' },
  { id: 'desert-colors', label: 'ألوان الصحراء' },
  { id: 'night-sky', label: 'سماء الليل' },
  { id: 'modern-editorial', label: 'تحريري حديث' },
  { id: 'ramadan', label: 'رمضان' },
  { id: 'eid', label: 'عيد' },
  { id: 'friday', label: 'رسائل الجمعة' },
  { id: 'motivational', label: 'تحفيز' },
  { id: 'graduation', label: 'تخرّج' },
  { id: 'birthday', label: 'عيد ميلاد' },
  { id: 'friendship', label: 'صداقة' },
  { id: 'gratitude', label: 'امتنان' },
  { id: 'personal-letters', label: 'رسائل شخصية' },
];

const CATEGORY_LABEL_MAP = new Map<TemplateCategory, string>(
  TEMPLATE_CATEGORIES.map((c) => [c.id, c.label])
);

export function getTemplateCategoryLabel(category?: TemplateCategory): string {
  if (!category) return 'عام';
  return CATEGORY_LABEL_MAP.get(category) || 'عام';
}

export type TemplateFilterMode = 'all' | 'favorites' | 'recent';

export interface TemplateFilterOptions {
  query?: string;
  category?: 'all' | TemplateCategory;
  ratio?: 'all' | CanvasRatio;
  mode?: TemplateFilterMode;
  favoriteIds?: string[];
  recentIds?: string[];
}

export function filterStudioTemplates(
  templates: StudioTemplate[],
  options: TemplateFilterOptions
): StudioTemplate[] {
  const {
    query = '',
    category = 'all',
    ratio = 'all',
    mode = 'all',
    favoriteIds = [],
    recentIds = [],
  } = options;

  const favSet = new Set(favoriteIds);
  const recentOrder = new Map<string, number>();
  recentIds.forEach((id, idx) => recentOrder.set(id, idx));

  const normQuery = normalizeArabic(query.trim());

  let list = templates.filter((tpl) => {
    if (mode === 'favorites' && !favSet.has(tpl.id)) return false;
    if (mode === 'recent' && !recentOrder.has(tpl.id)) return false;
    if (category !== 'all' && tpl.category !== category) return false;
    if (ratio !== 'all' && tpl.ratio !== ratio && !(tpl.supportedRatios || []).includes(ratio)) {
      return false;
    }
    if (!normQuery) return true;
    const catLabel = getTemplateCategoryLabel(tpl.category);
    const haystack = normalizeArabic(
      [
        tpl.name,
        tpl.subtitle,
        catLabel,
        tpl.primaryFont || '',
        ...(tpl.tags || []),
      ].join(' ')
    );
    return haystack.includes(normQuery);
  });

  if (mode === 'recent') {
    list = [...list].sort(
      (a, b) => (recentOrder.get(a.id) ?? 999) - (recentOrder.get(b.id) ?? 999)
    );
  }
  return list;
}

const PLACEHOLDER_TEXT = 'اكتب رسالتك هنا...';

/** Identify the primary editable quote/message layer inside any layer stack */
export function getPrimaryTextLayer(layers: StudioLayer[]): StudioLayer | null {
  const named = layers.find((l) => l.type === 'text' && l.name === 'النص الرئيسي');
  if (named) return named;
  const textLayers = layers.filter((l) => l.type === 'text');
  if (textLayers.length === 0) return null;
  // Choose the text layer with the largest fontSize (ties broken by longest text)
  return [...textLayers].sort((a, b) => {
    const fsDiff = (b.fontSize || 0) - (a.fontSize || 0);
    if (fsDiff !== 0) return fsDiff;
    return (b.text?.length || 0) - (a.text?.length || 0);
  })[0];
}

export function isMeaningfulUserText(text?: string): boolean {
  const trimmed = (text || '').trim();
  return trimmed.length > 0 && trimmed !== PLACEHOLDER_TEXT;
}

/**
 * Instantiate a template's layers with fresh IDs, optionally preserving the
 * user's current message text and auto-fitting font size to avoid Arabic clipping.
 */
export function instantiateTemplateLayers(
  template: StudioTemplate,
  options: {
    preserveText?: boolean;
    currentText?: string;
    seed?: number;
  } = {}
): { layers: StudioLayer[]; primaryId: string | null } {
  const seed = options.seed ?? Date.now();
  const cloned = template.layers.map((layer, idx) => ({
    ...layer,
    id: `${template.id}-${idx}-${seed}`,
  }));

  const primary = getPrimaryTextLayer(cloned);
  if (
    primary &&
    options.preserveText &&
    isMeaningfulUserText(options.currentText)
  ) {
    const nextText = (options.currentText || '').trim();
    const artboard = getLogicalArtboardSize(template.ratio);
    const hasDiac = hasArabicDiacritics(nextText);
    const nextLineHeight = hasDiac
      ? Math.max(1.85, primary.lineHeight ?? 1.7)
      : primary.lineHeight ?? 1.65;
    const fitted = computeAutoFontSize(
      nextText,
      Math.max(170, Math.round(artboard.width * 0.68)),
      Math.min(220, Math.round(artboard.height * 0.4)),
      {
        lineHeight: nextLineHeight,
        minSize: 15,
        maxSize: Math.min(34, primary.fontSize ?? 30),
        hasDiacritics: hasDiac,
      }
    );
    primary.text = nextText;
    primary.fontSize = fitted;
    primary.lineHeight = nextLineHeight;
    primary.letterSpacing = 0;
    primary.smartWrap = true;
    if (hasDiac) primary.diacriticSafe = true;
  }

  return { layers: cloned, primaryId: primary ? primary.id : cloned[0]?.id ?? null };
}

export function pushRecentTemplateId(prev: string[], id: string, max = 16): string[] {
  return [id, ...prev.filter((x) => x !== id)].slice(0, max);
}

export function parseIdListStorage(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === 'string' && x.length > 0);
  } catch {
    return [];
  }
}
