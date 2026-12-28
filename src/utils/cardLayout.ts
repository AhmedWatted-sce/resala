import { getTodayKey } from '../data/quotes';

export const REFLECTION_DRAFTS_KEY = 'risala_reflection_drafts_v1';
export const RECENT_QUOTES_KEY = 'risala_recent_quotes_v1';
export const FEED_MODE_KEY = 'risala_feed_mode_v1';

/** Strip Arabic diacritics (tashkeel) and tatweel so font sizing reflects visual glyphs */
export function visibleArabicLength(text: string): number {
  return text
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .trim().length;
}

export type QuoteLengthTier = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export function getQuoteLengthTier(text: string): QuoteLengthTier {
  const len = visibleArabicLength(text);
  if (len <= 38) return 'xs';
  if (len <= 75) return 'sm';
  if (len <= 130) return 'md';
  if (len <= 210) return 'lg';
  return 'xl';
}

export function getAdaptiveQuoteTypography(
  text: string,
  variant: 'hero' | 'fullscreen' | 'thumbnail' | 'mini'
): string {
  const tier = getQuoteLengthTier(text);
  if (variant === 'mini') {
    return 'text-[9px] leading-[1.6]';
  }
  if (variant === 'thumbnail') {
    if (tier === 'xs' || tier === 'sm') return 'text-[15.5px] sm:text-[16.5px] leading-[1.82]';
    if (tier === 'md') return 'text-[14px] sm:text-[15px] leading-[1.8]';
    return 'text-[12.5px] sm:text-[13.5px] leading-[1.72]';
  }
  if (variant === 'fullscreen') {
    switch (tier) {
      case 'xs':
        return 'text-[clamp(26px,4.4vh,42px)] leading-[1.82]';
      case 'sm':
        return 'text-[clamp(22px,3.6vh,34px)] leading-[1.84]';
      case 'md':
        return 'text-[clamp(19px,3.0vh,28px)] leading-[1.82]';
      case 'lg':
        return 'text-[clamp(16px,2.5vh,23px)] leading-[1.78]';
      case 'xl':
        return 'text-[clamp(14px,2.1vh,19px)] leading-[1.72]';
    }
  }
  // hero variant (supports taller desktop cards and compact 600px laptops)
  switch (tier) {
    case 'xs':
      return 'text-[clamp(21px,3.7vh,35px)] leading-[1.84]';
    case 'sm':
      return 'text-[clamp(18.5px,3.15vh,30px)] leading-[1.85]';
    case 'md':
      return 'text-[clamp(16px,2.6vh,24px)] leading-[1.82]';
    case 'lg':
      return 'text-[clamp(14px,2.15vh,20px)] leading-[1.76]';
    case 'xl':
      return 'text-[clamp(12.5px,1.8vh,16.5px)] leading-[1.7]';
  }
}

export interface WeekDayStatus {
  key: string;
  label: string;
  fullDateLabel: string;
  tooltip: string;
  visited: boolean;
  isToday: boolean;
}

export function buildWeekDaysStrip(
  visitedDays: string[],
  now: Date = new Date()
): WeekDayStatus[] {
  const visitedSet = new Set(visitedDays);
  const todayKey = getTodayKey(now);

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - i));
    const key = getTodayKey(d);
    const label = d.toLocaleDateString('ar-EG', { weekday: 'narrow' });
    const fullDateLabel = d.toLocaleDateString('ar-EG', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
    const visited = visitedSet.has(key);
    const isToday = key === todayKey;
    const statusText = visited ? 'تمّت القراءة' : 'لم تُقرأ بعد';
    return {
      key,
      label,
      fullDateLabel,
      tooltip: `${fullDateLabel}${isToday ? ' (اليوم)' : ''} · ${statusText}`,
      visited,
      isToday,
    };
  });
}

export function pushRecentQuoteId(
  current: string[],
  quoteId: string,
  maxItems: number = 8
): string[] {
  const deduped = current.filter((id) => id !== quoteId);
  return [quoteId, ...deduped].slice(0, maxItems);
}

export function readDraftMap(raw: string | null): Record<string, string> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function readStringArray(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
